import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { analyzeTextForAI } from '@/lib/integrity/ai-detection';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const BodySchema = z.object({
  text: z.string().min(20, 'Text must be at least 20 characters').max(50000),
  submissionId: z.string().uuid().optional(),
  discussionReplyId: z.string().uuid().optional(),
  studentId: z.string().uuid(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    assertCan(session, 'integrity', 'read', 'school');

    const rl = await rateLimit('integrity.ai-detection', session.sub, { limit: 20, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = BodySchema.parse(await req.json());

    const { db } = await import('@/lib/db');
    const student = await db.studentProfile.findFirst({
      where: { userId: body.studentId, user: { schools: { some: { schoolId: session.schoolId } } } },
      select: { userId: true },
    });
    if (!student) return NextResponse.json(err('Student not found in this school'), { status: 404 });

    const baseline = await db.studentWritingBaseline.findUnique({
      where: { studentId: body.studentId },
    });

    const result = await analyzeTextForAI({
      text: body.text,
      studentId: body.studentId,
      schoolId: session.schoolId,
      submissionId: body.submissionId,
      discussionReplyId: body.discussionReplyId,
      baseline: baseline ? {
        avgSentenceLength: Number(baseline.avgSentenceLength),
        sentenceLengthStdDev: Number(baseline.sentenceLengthStdDev),
        avgWordLength: Number(baseline.avgWordLength),
        wordLengthStdDev: Number(baseline.wordLengthStdDev),
        typeTokenRatio: Number(baseline.typeTokenRatio),
        ttrStdDev: Number(baseline.ttrStdDev),
        avgPerplexity: Number(baseline.avgPerplexity),
        burstinessIndex: Number(baseline.burstinessIndex),
        submissionCount: baseline.submissionCount,
      } : null,
    });

    const report = await db.aIDetectionReport.create({
        data: {
          submissionId: body.submissionId ?? null,
          discussionReplyId: body.discussionReplyId ?? null,
          schoolId: session.schoolId,
          studentId: body.studentId,
          textHash: result.textHash,
          textLength: result.textLength,
          aiProbability: result.aiProbability,
          confidenceLevel: result.confidenceLevel,
          riskLevel: result.riskLevel,
          perplexityScore: result.signals.perplexityScore,
          burstinessScore: result.signals.burstinessScore,
          stylometricScore: result.signals.stylometricScore,
          vocabularyRichnessScore: result.signals.vocabularyRichnessScore,
          sentenceLengthVariance: result.signals.sentenceLengthVariance,
          writingHistoryDeviation: result.signals.writingHistoryDeviation,
          flaggedExcerpts: result.flaggedExcerpts,
          explanation: result.explanation,
          recommendations: result.recommendations,
          engineVersion: result.engineVersion,
        },
      });

    return ok({ ...result, reportId: report.id, disclaimer: 'Signal-based review tool only; this is not a definitive accusation and requires teacher review.' });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
