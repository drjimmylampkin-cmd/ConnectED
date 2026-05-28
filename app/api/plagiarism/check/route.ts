import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { checkForPlagiarism } from '@/lib/integrity/plagiarism';
import { ok, err } from '@/lib/api/response';
import { IntegrationConfigError } from '@/lib/integrations/types';
import { runIntegrationOperation } from '@/lib/integrations/registry';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

const BodySchema = z.object({
  submissionId: z.string().uuid(),
  text: z.string().min(50).max(100000),
  courseId: z.string().uuid(),
  assignmentId: z.string().uuid(),
  studentId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    assertCan(session, 'integrity', 'read', 'school');

    const rl = await rateLimit('integrity.plagiarism', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = BodySchema.parse(await req.json());

    if (process.env.NODE_ENV === 'production' && process.env.TURNITIN_API_KEY) {
      const providerResult = await runIntegrationOperation({
        schoolId: session.schoolId,
        type: 'turnitin',
        operation: 'send',
        actorId: session.sub,
        payload: body,
      });
      return ok(providerResult);
    }

    const { db } = await import('@/lib/db');
    const submission = await db.submission.findFirst({
      where: { id: body.submissionId, studentId: body.studentId, assignmentId: body.assignmentId, assignment: { courseId: body.courseId, course: { schoolId: session.schoolId } } },
      select: { id: true },
    });
    if (!submission) return NextResponse.json(err('Submission not found in this school'), { status: 404 });

    // Fetch other submissions for same assignment to check student-to-student similarity
    let previousSubmissions: Array<{ submissionId: string; studentId: string; text: string }> = [];
    try {
      const submissions = await db.submission.findMany({
        where: {
          assignmentId: body.assignmentId,
          studentId: { not: body.studentId },
          status: { in: ['SUBMITTED', 'GRADED', 'RETURNED'] },
        },
        select: { id: true, studentId: true, body: true },
        take: 50,
      });
      previousSubmissions = submissions
        .filter((s: { body: string | null }) => s.body !== null)
        .map((s: { id: string; studentId: string; body: string | null }) => ({ submissionId: s.id, studentId: s.studentId, text: s.body! }));
    } catch {
      // Gracefully degrade
    }

    const result = await checkForPlagiarism({
      text: body.text,
      submissionId: body.submissionId,
      studentId: body.studentId,
      schoolId: session.schoolId,
      courseId: body.courseId,
      assignmentId: body.assignmentId,
      previousSubmissionTexts: previousSubmissions,
    });

    const report = await db.plagiarismReport.create({
      data: {
        submissionId: body.submissionId,
        schoolId: session.schoolId,
        similarityScore: result.similarityScore,
        riskLevel: result.riskLevel,
        matchedSources: result.matchedSources,
        highlightedText: result.highlightedText,
        status: 'pending',
        engineVersion: result.engineVersion,
      },
    });

    // FERPA: log access to student integrity data
    await writeAuditLog({
      schoolId: session.schoolId,
      actorId: session.sub,
      targetId: body.studentId,
      resource: 'plagiarism_report',
      action: 'create',
      diff: { after: { reportId: report.id, riskLevel: result.riskLevel } },
      request: req,
    });

    return ok({ ...result, reportId: report.id });
  } catch (e) {
    if (e instanceof IntegrationConfigError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    if (e instanceof Error && 'statusCode' in e && typeof (e as { statusCode?: unknown }).statusCode === 'number') {
      return NextResponse.json(err(e.message), { status: (e as { statusCode: number }).statusCode });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
