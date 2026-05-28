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
      rateLimitKey: 'submission.draft',
      rateLimitMax: 120,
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

    if (body.submissionId) {
      const existing = await db.submission.findFirst({
        where: {
          id: body.submissionId,
          assignmentId,
          studentId: guarded.ctx.session.sub,
          status: 'DRAFT',
        },
      });

      if (!existing) {
        return NextResponse.json(err('Draft not found'), { status: 404 });
      }

      const updated = await db.submission.update({
        where: { id: existing.id },
        data: {
          body: body.body ?? existing.body,
          fileKeys: body.fileKeys.length > 0 ? body.fileKeys : existing.fileKeys,
        },
      });

      return ok(updated);
    }

    const attemptNumber = await nextAttemptNumber(
      assignmentId,
      guarded.ctx.session.sub,
    );

    const draft = await db.submission.create({
      data: {
        assignmentId,
        studentId: guarded.ctx.session.sub,
        attemptNumber,
        status: 'DRAFT',
        body: body.body ?? null,
        fileKeys: body.fileKeys,
      },
    });

    return ok(draft);
  });
}
