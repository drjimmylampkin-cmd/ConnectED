import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const bodySchema = z.object({
  submissionId: z.string().uuid().optional(),
  body: z.string().max(50_000).optional(),
  fileKeys: z.array(z.string()).max(10).default([]),
});

async function nextAttemptNumber(assignmentId: string, studentId: string) {
  const latest = await db.submission.findFirst({
    where: { assignmentId, studentId },
    orderBy: { attemptNumber: 'desc' },
    select: { attemptNumber: true },
  });
  return (latest?.attemptNumber ?? 0) + 1;
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'submission',
      action: 'create',
      scope: 'own',
      requireSchool: true,
      rateLimitKey: 'submission.submit',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { id: assignmentId } = paramsSchema.parse(await params);
    const body = bodySchema.parse(await request.json());

    const assignment = await db.assignment.findFirst({
      where: {
        id: assignmentId,
        course: { schoolId: guarded.ctx.schoolId },
      },
    });

    if (!assignment) {
      return NextResponse.json(err('Assignment not found'), { status: 404 });
    }

    const now = new Date();
    const isLate = assignment.dueAt ? now > assignment.dueAt : false;

    if (!isLate && !assignment.allowLateSubmit && assignment.lockAt && now > assignment.lockAt) {
      return NextResponse.json(err('Assignment is locked'), { status: 403 });
    }

    const status: 'SUBMITTED' | 'LATE' = isLate ? 'LATE' : 'SUBMITTED';

    if (body.submissionId) {
      const existing = await db.submission.findFirst({
        where: {
          id: body.submissionId,
          assignmentId,
          studentId: guarded.ctx.session.sub,
        },
      });

      if (!existing) {
        return NextResponse.json(err('Submission not found'), { status: 404 });
      }

      if (existing.status !== 'DRAFT' && existing.status !== 'RETURNED') {
        return NextResponse.json(err('Submission is not in a submittable state'), { status: 409 });
      }

      const submitted = await db.submission.update({
        where: { id: existing.id },
        data: {
          status,
          body: body.body ?? existing.body,
          fileKeys: body.fileKeys.length > 0 ? body.fileKeys : existing.fileKeys,
          submittedAt: now,
          isLate,
        },
      });

      return ok(submitted);
    }

    const submitted = await db.submission.create({
      data: {
        assignmentId,
        studentId: guarded.ctx.session.sub,
        attemptNumber: await nextAttemptNumber(assignmentId, guarded.ctx.session.sub),
        status,
        body: body.body ?? null,
        fileKeys: body.fileKeys,
        submittedAt: now,
        isLate,
      },
    });

    return ok(submitted);
  });
}
