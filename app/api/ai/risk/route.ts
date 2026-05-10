/**
 * POST /api/ai/risk
 *
 * Computes academic risk for a student. Risk factors are computed
 * deterministically from persisted attendance, grade, missing-work, late
 * submission, and engagement records (lib/ai/risk.ts). Claude / OpenAI is
 * used only to summarise those factors via lib/ai/provider with strict
 * zod-validated JSON output (lib/ai/json-schema). When AI is unavailable
 * or its output fails validation, the route returns the deterministic
 * score plus a deterministic per-tier recommendation set rather than
 * fabricating content.
 *
 * Access: roles with `analytics:read:school`.
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, err, handleError } from '@/lib/api/response';
import { track } from '@/lib/analytics/track';
import { rateLimit } from '@/lib/rate-limit';
import { computeDeterministicRisk } from '@/lib/ai/risk';
import { generateValidatedJson } from '@/lib/ai/provider';
import { riskSummarySchema } from '@/lib/ai/json-schema';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

const bodySchema = z.object({ studentId: z.string().uuid() });

function deterministicRecommendations(tier: string): string[] {
  if (tier === 'critical' || tier === 'high') return [
    'Schedule a counselor or teacher conference using the listed risk factors as the agenda.',
    'Create a short recovery plan for missing work and attendance barriers.',
    'Notify guardians according to school policy and document follow-up.',
  ];
  if (tier === 'medium') return [
    'Check in weekly on upcoming assignments and attendance patterns.',
    'Offer targeted practice for courses with the lowest grade evidence.',
  ];
  return ['Continue routine monitoring and reinforce current successful habits.'];
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    assertCan(session, 'analytics', 'read', 'school');

    const rl = await rateLimit('ai.risk', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status:  429,
        headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = bodySchema.parse(await request.json());

    const student = await db.studentProfile.findFirst({
      where: {
        userId: body.studentId,
        user:   { schools: { some: { schoolId: session.schoolId } } },
      },
      select: { userId: true },
    });
    if (!student) return NextResponse.json(err('Student not found in this school'), { status: 404 });

    const deterministic = await computeDeterministicRisk(session.schoolId, body.studentId);

    let summary: { summary: string; recommendations: string[]; citedFactors: string[] } = {
      summary: `Deterministic ${deterministic.tier} risk score ${deterministic.score} computed from persisted attendance, grade, missing-work, late-submission, and engagement records.`,
      recommendations: deterministicRecommendations(deterministic.tier),
      citedFactors:    Object.keys(deterministic.factors),
    };
    let aiSummaryUnavailable: string | null = null;

    if (process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY) {
      try {
        const ai = await generateValidatedJson({
          mode:      'risk_summary',
          maxTokens: 900,
          system:    'Summarize only the deterministic risk factors provided. Return strict JSON. Do not create new factors, scores, or claims.',
          prompt:    JSON.stringify(deterministic),
          metadata:  { schoolId: session.schoolId, studentId: body.studentId },
        }, riskSummarySchema);
        summary = ai.output;
      } catch (error) {
        aiSummaryUnavailable = error instanceof Error ? error.message : String(error);
        logger.warn('AI risk summary unavailable; returning deterministic score', { error: aiSummaryUnavailable });
      }
    } else {
      aiSummaryUnavailable = 'AI summary unavailable: configure ANTHROPIC_API_KEY or OPENAI_API_KEY.';
    }

    const saved = await db.riskScore.create({
      data: {
        studentId:    body.studentId,
        schoolId:     session.schoolId,
        score:        deterministic.score,
        tier:         deterministic.tier,
        factors: {
          ...deterministic.factors,
          weights:              deterministic.weights,
          evidence:             deterministic.evidence,
          aiSummaryUnavailable,
        },
        modelVersion: 'deterministic-risk-v1',
      },
    });

    track('ai.risk_computed', session.sub, session.schoolId, {
      studentId:   body.studentId,
      riskScoreId: saved.id,
      score:       deterministic.score,
      tier:        deterministic.tier,
    });

    return ok({ id: saved.id, ...deterministic, summary, aiSummaryUnavailable });
  });
}
