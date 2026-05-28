import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  submissionId: z.string().uuid(),
});

const patchSchema = z.object({
  score: z.number().min(0).optional(),
  feedback: z.string().max(8000).optional(),
  rubricScores: z.record(z.unknown()).optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'grade',
      action: 'write',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'grading.save',
      rateLimitMax: 300,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { submissionId } = paramsSchema.parse(await params);
    const body = patchSchema.parse(await request.json());

    const submission = await db.submission.findFirst({
      where: {
        id: submissionId,
        assignment: { course: { schoolId: guarded.ctx.schoolId } },
      },
      select: { id: true, studentId: true, status: true, score: true, gradedAt: true, gradedBy: true, feedback: true },
    });

    if (!submission) {
      return NextResponse.json(err('Submission not found'), { status: 404 });
    }

    const isGrading = body.score != null;

    const updated = await db.submission.update({
      where: { id: submissionId },
      data: {
        ...(body.score !== undefined ? { score: new Prisma.Decimal(body.score) } : {}),
        ...(body.feedback !== undefined ? { feedback: body.feedback } : {}),
        ...(body.rubricScores !== undefined ? { rubricScores: body.rubricScores as Prisma.InputJsonValue } : {}),
        ...(isGrading
          ? {
              status: 'GRADED',
              gradedAt: new Date(),
              gradedBy: guarded.ctx.session.sub,
            }
          : {}),
      },
    });

    await writeAuditLog({
      schoolId: guarded.ctx.schoolId,
      actorId: guarded.ctx.session.sub,
      targetId: submission.studentId,
      resource: 'submission',
      action: 'grade.update',
      diff: {
        before: { status: submission.status, score: submission.score, feedback: submission.feedback },
        after: { status: updated.status, score: updated.score, feedback: updated.feedback },
      },
      request,
    });

    return ok(updated);
  });
}
