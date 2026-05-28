import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  submissionId: z.string().uuid(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ submissionId: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'submission',
      action: 'grade',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'grading.return',
      rateLimitMax: 300,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { submissionId } = paramsSchema.parse(await params);

    const submission = await db.submission.findFirst({
      where: {
        id: submissionId,
        assignment: { course: { schoolId: guarded.ctx.schoolId } },
      },
      select: { id: true, studentId: true, status: true },
    });

    if (!submission) {
      return NextResponse.json(err('Submission not found'), { status: 404 });
    }

    const updated = await db.submission.update({
      where: { id: submissionId },
      data: { status: 'RETURNED' },
    });

    // Notify the student. Notification has no schoolId/data fields in this
    // schema — submission context is conveyed via actionUrl.
    await db.notification.create({
      data: {
        userId: submission.studentId,
        type: 'assignment.returned',
        title: 'Submission returned',
        body: 'Your teacher has returned a graded submission.',
        actionUrl: `/submissions/${submissionId}`,
      },
    });

    await writeAuditLog({
      schoolId: guarded.ctx.schoolId,
      actorId: guarded.ctx.session.sub,
      targetId: submission.studentId,
      resource: 'submission',
      action: 'grade.return',
      diff: {
        before: { status: submission.status },
        after: { status: updated.status },
      },
      request,
    });

    return ok(updated);
  });
}
