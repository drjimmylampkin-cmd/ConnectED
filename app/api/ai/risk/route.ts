/**
 * POST /api/ai/risk
 *
 * Computes academic risk for a student. Pulls real signals from the
 * database (attendance, graded submissions, missed assignments, late
 * submissions, login engagement), produces a deterministic weighted
 * score, persists a RiskScore row, and asks the configured AI provider
 * (when available) for narrative intervention recommendations with
 * strict JSON validation and a safe fallback when AI is unavailable.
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
import { ok, err, handleError } from '@/lib/api/response';
import { track } from '@/lib/analytics/track';
import { rateLimit } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';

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
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    assertCan(session, 'analytics', 'read', 'school');
    const schoolId = requireSessionSchoolId(session);

    const rl = await rateLimit('ai.risk', session.sub, { limit: 10, windowSec: 3600 });
    if (!rl.allowed) return NextResponse.json(err('Too many requests'), { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });

    const body = bodySchema.parse(await request.json());

    // Caller cannot compute risk for a student outside their school. Confirm
    // tenant membership before any DB reads.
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
    } catch (error) {
      // RiskScore.studentId has a FK to StudentProfile.userId, so a request
      // for a non-student user (or one without a profile) returns the score
      // but skips persistence rather than failing the whole call.
      logger.warn('RiskScore persistence skipped', {
        studentId: body.studentId,
        error:     error instanceof Error ? error.message : String(error),
      });
    }

    track('ai.risk_computed', session.sub, schoolId, {
      studentId:    body.studentId,
      tier:         score.tier,
      score:        score.score,
      persisted,
    });

    // FERPA: log access to student risk data
    await writeAuditLog({
      schoolId,
      actorId: session.sub,
      targetId: body.studentId,
      resource: 'risk_score',
      action: 'compute',
      diff: { after: { tier: score.tier, score: score.score } },
      request,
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
  });
}
