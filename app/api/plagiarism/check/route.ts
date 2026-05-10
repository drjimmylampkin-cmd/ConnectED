import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { checkForPlagiarism } from '@/lib/integrity/plagiarism';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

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
    if (!rl.allowed) return NextResponse.json(err('Too many requests'), { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });

    const body = BodySchema.parse(await req.json());
    const { db } = await import('@/lib/db');
    const submission = await db.submission.findFirst({
      where: { id: body.submissionId, studentId: body.studentId, assignmentId: body.assignmentId, assignment: { courseId: body.courseId, course: { schoolId: session.schoolId } } },
      select: { id: true },
    });
    if (!submission) return NextResponse.json(err('Submission not found in this school'), { status: 404 });

    const result = await checkForPlagiarism({ ...body, schoolId: session.schoolId });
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

    return ok({ ...result, reportId: report.id });
  } catch (e) {
    if (e instanceof z.ZodError) return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    if (e instanceof Error && 'statusCode' in e && typeof (e as { statusCode?: unknown }).statusCode === 'number') {
      return NextResponse.json(err(e.message), { status: (e as { statusCode: number }).statusCode });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
