/**
 * POST /api/ai/risk
 *
 * Computes academic risk for a student. Pulls real signals from the
 * database (attendance, graded submissions, missed assignments, late
 * submissions, login engagement), produces a deterministic weighted
 * score, persists a RiskScore row, and asks Claude (when configured)
 * for narrative intervention recommendations with strict JSON
 * validation and a safe fallback when AI is unavailable.
 *
 * Access: roles with `analytics:read:school` (teacher, counselor,
 * school_admin, super_admin).
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { db } from '@/lib/db';
import {
  computeRiskSignals,
  scoreRisk,
  generateRecommendations,
  MODEL_VERSION,
  type RiskSignals,
  type RiskScore,
} from '@/lib/risk';
import { ok, handleError } from '@/lib/api/response';
import { ok, err, handleError } from '@/lib/api/response';
import { track } from '@/lib/analytics/track';
import { rateLimit } from '@/lib/rate-limit';
import { computeDeterministicRisk } from '@/lib/ai/risk';
import { generateValidatedJson } from '@/lib/ai/provider';
import { riskSummarySchema } from '@/lib/ai/json-schema';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

const bodySchema = z.object({
  studentId:    z.string().uuid(),
  lookbackDays: z.number().int().min(7).max(180).optional(),
});

interface RiskResponse {
  studentId:       string;
  signals:         RiskSignals;
  score:           number;
  tier:            RiskScore['tier'];
  factors:         RiskScore['factors'];
  recommendations: string[];
  modelVersion:    string;
  computedAt:      string;
  persisted:       boolean;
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
    const session  = await requireSession();
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    assertCan(session, 'analytics', 'read', 'school');
    const schoolId = requireSessionSchoolId(session);

    const rl = await rateLimit('ai.risk', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) return NextResponse.json(err('Too many requests'), { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });

    const body = bodySchema.parse(await request.json());
    const student = await db.studentProfile.findFirst({ where: { userId: body.studentId, user: { schools: { some: { schoolId: session.schoolId } } } }, select: { userId: true } });
    if (!student) return NextResponse.json(err('Student not found in this school'), { status: 404 });

    // Caller cannot compute risk for a student outside their school. The
    // student lookup confirms tenant membership before any DB reads.
    const member = await db.schoolUser.findFirst({
      where: { userId: body.studentId, schoolId, isActive: true },
      select: { id: true },
    });
    if (!member) throw Object.assign(new Error('Student not found in this school'), { statusCode: 404 });

    const signals = await computeRiskSignals(body.studentId, schoolId, {
      lookbackDays: body.lookbackDays,
    });
    const score = scoreRisk(signals);
    const recommendations = await generateRecommendations(signals, score);

    let persisted = false;
    try {
      await db.riskScore.create({
        data: {
          studentId:    body.studentId,
          schoolId,
          score:        score.score,
          factors:      score.factors,
          tier:         score.tier,
          modelVersion: MODEL_VERSION,
        },
      });
      persisted = true;
    } catch (err) {
      // RiskScore.studentId has a FK to StudentProfile.userId, so a request
      // for a non-student user (or one without a profile) returns the score
      // but skips persistence rather than failing the whole call.
      const { logger } = await import('@/lib/logger');
      logger.warn('RiskScore persistence skipped', {
        studentId: body.studentId,
        error:     err instanceof Error ? err.message : String(err),
      });
    }

    track('ai.risk_computed', session.sub, schoolId, {
      studentId:    body.studentId,
      tier:         score.tier,
      score:        score.score,
      persisted,
    });

    const response: RiskResponse = {
      studentId:       body.studentId,
      signals,
      score:           score.score,
      tier:            score.tier,
      factors:         score.factors,
      recommendations,
      modelVersion:    MODEL_VERSION,
      computedAt:      signals.computedAt.toISOString(),
      persisted,
    };
    return ok(response);
    const deterministic = await computeDeterministicRisk(session.schoolId, body.studentId);
    let summary: { summary: string; recommendations: string[]; citedFactors: string[] } = {
      summary: `Deterministic ${deterministic.tier} risk score ${deterministic.score} computed from persisted attendance, grade, missing work, late submission, and engagement records.`,
      recommendations: deterministicRecommendations(deterministic.tier),
      citedFactors: Object.keys(deterministic.factors),
    };
    let aiSummaryUnavailable: string | null = null;

    if (process.env.ANTHROPIC_API_KEY || process.env.OPENAI_API_KEY) {
      try {
        const ai = await generateValidatedJson({
          mode: 'risk_summary',
          maxTokens: 900,
          system: 'Summarize only the deterministic risk factors provided. Return strict JSON. Do not create new factors, scores, or claims.',
          prompt: JSON.stringify(deterministic),
          metadata: { schoolId: session.schoolId, studentId: body.studentId },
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
        studentId: body.studentId,
        schoolId: session.schoolId,
        score: deterministic.score,
        tier: deterministic.tier,
        factors: { ...deterministic.factors, weights: deterministic.weights, evidence: deterministic.evidence, aiSummaryUnavailable },
        modelVersion: 'deterministic-risk-v1',
      },
    });

    track('ai.risk_computed', session.sub, session.schoolId, { studentId: body.studentId, riskScoreId: saved.id, score: deterministic.score });
    return ok({ id: saved.id, ...deterministic, summary, aiSummaryUnavailable });
  });
}
