/**
 * Academic risk scoring service.
 *
 * Two layers:
 *   1. computeRiskSignals(studentId, schoolId, …) — pulls real signals from DB
 *      (AttendanceRecord, Submission, Enrollment, Assignment, UserSession).
 *   2. scoreRisk(signals) — deterministic weighted-factor score in [0, 1].
 *
 * An optional generateRecommendations() function asks Claude for narrative
 * intervention actions (zod-validated) but always returns a safe deterministic
 * fallback if AI is unavailable or the response fails validation.
 *
 * The score itself is NEVER hallucinated by an LLM. The previous version of
 * /api/ai/risk took signals from request body and asked Claude to return a
 * JSON score, which was parsed without validation and not persisted. This
 * module fixes both issues.
 */

import { z } from 'zod';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';
import { getAnthropicClient, AI_MODEL, isAIEnabled, MAX_TOKENS } from '@/lib/ai/client';

export const MODEL_VERSION = 'connected-risk-v1';

// ─── Signals ─────────────────────────────────────────────────────────────────

export interface RiskSignals {
  attendancePct:     number;   // 0–100
  avgGrade:          number;   // 0–100, percentage of points-earned / points-possible
  missedAssignments: number;
  lateSubmissions:   number;
  loginDaysLast14:   number;   // 0–14
  sampleSize: {
    attendanceRecords:  number;
    gradedSubmissions:  number;
    pastDueAssignments: number;
  };
  computedAt: Date;
}

export interface ComputeSignalsOptions {
  lookbackDays?: number;       // default 30 — used for attendance, grades, missed
}

const DEFAULT_LOOKBACK_DAYS = 30;
const ENGAGEMENT_WINDOW_DAYS = 14;

const PRESENT_STATUSES = new Set(['PRESENT', 'EXCUSED', 'REMOTE']);
const SUBMITTED_STATUSES = ['SUBMITTED', 'LATE', 'GRADED', 'RETURNED', 'EXCUSED'] as const;
const GRADED_STATUSES    = ['GRADED', 'RETURNED'] as const;

export async function computeRiskSignals(
  studentId: string,
  schoolId: string,
  opts: ComputeSignalsOptions = {},
): Promise<RiskSignals> {
  const lookbackDays  = opts.lookbackDays ?? DEFAULT_LOOKBACK_DAYS;
  const now           = new Date();
  const lookbackStart = new Date(now.getTime() - lookbackDays * 86_400_000);
  const engagementStart = new Date(now.getTime() - ENGAGEMENT_WINDOW_DAYS * 86_400_000);

  // ── Attendance ────────────────────────────────────────────────────────────
  const attendanceRecords = await db.attendanceRecord.findMany({
    where: {
      studentId,
      schoolId,
      date: { gte: lookbackStart, lte: now },
    },
    select: { status: true },
  });

  const attendanceTotal   = attendanceRecords.length;
  const attendancePresent = attendanceRecords.filter(
    (r: { status: string }) => PRESENT_STATUSES.has(r.status),
  ).length;
  // No records = no marks against the student. Assume 100% rather than 0 so a
  // freshly-enrolled student is not flagged critical on day one.
  const attendancePct = attendanceTotal > 0
    ? (attendancePresent / attendanceTotal) * 100
    : 100;

  // ── Graded submissions in the lookback window ─────────────────────────────
  const gradedSubs = await db.submission.findMany({
    where: {
      studentId,
      status: { in: GRADED_STATUSES as unknown as string[] },
      gradedAt: { gte: lookbackStart },
      score: { not: null },
    },
    select: {
      score:    true,
      isLate:   true,
      assignment: { select: { pointsPossible: true, courseId: true } },
    },
  });

  const gradePcts: number[] = [];
  for (const s of gradedSubs as Array<{
    score: { toString(): string } | null;
    isLate: boolean;
    assignment: { pointsPossible: { toString(): string }; courseId: string };
  }>) {
    const possible = Number(s.assignment.pointsPossible);
    if (possible > 0 && s.score !== null) {
      gradePcts.push((Number(s.score) / possible) * 100);
    }
  }
  const avgGrade = gradePcts.length > 0
    ? gradePcts.reduce((a, b) => a + b, 0) / gradePcts.length
    : 100;
  const lateSubmissions = (gradedSubs as Array<{ isLate: boolean }>).filter(s => s.isLate).length;

  // ── Missed assignments: published, due in window, no submission attempt ────
  const enrollments = await db.enrollment.findMany({
    where: { studentId, status: 'ACTIVE' },
    select: { courseId: true },
  });
  const courseIds = (enrollments as Array<{ courseId: string }>).map(e => e.courseId);

  let missedAssignments = 0;
  let pastDueCount      = 0;
  if (courseIds.length > 0) {
    const pastDue = await db.assignment.findMany({
      where: {
        courseId:    { in: courseIds },
        isPublished: true,
        dueAt:       { gte: lookbackStart, lte: now },
      },
      select: { id: true },
    });
    pastDueCount = pastDue.length;

    if (pastDueCount > 0) {
      const submitted = await db.submission.findMany({
        where: {
          studentId,
          assignmentId: { in: (pastDue as Array<{ id: string }>).map(a => a.id) },
          status:       { in: SUBMITTED_STATUSES as unknown as string[] },
        },
        select: { assignmentId: true },
      });
      const submittedIds = new Set(
        (submitted as Array<{ assignmentId: string }>).map(s => s.assignmentId),
      );
      missedAssignments = pastDueCount - submittedIds.size;
    }
  }

  // ── Engagement: distinct login days in the last 14 days ───────────────────
  const sessions = await db.userSession.findMany({
    where: {
      userId:    studentId,
      createdAt: { gte: engagementStart },
    },
    select: { createdAt: true },
  });
  const distinctDays = new Set(
    (sessions as Array<{ createdAt: Date }>).map(s =>
      s.createdAt.toISOString().slice(0, 10),
    ),
  );
  const loginDaysLast14 = Math.min(ENGAGEMENT_WINDOW_DAYS, distinctDays.size);

  return {
    attendancePct:    round2(attendancePct),
    avgGrade:         round2(avgGrade),
    missedAssignments,
    lateSubmissions,
    loginDaysLast14,
    sampleSize: {
      attendanceRecords:  attendanceTotal,
      gradedSubmissions:  gradedSubs.length,
      pastDueAssignments: pastDueCount,
    },
    computedAt: now,
  };
}

// ─── Score ───────────────────────────────────────────────────────────────────

export type RiskTier = 'low' | 'medium' | 'high' | 'critical';

export interface RiskFactors {
  attendance:  number;   // 0–1 risk contribution
  grades:      number;
  submissions: number;
  engagement:  number;
}

export interface RiskScore {
  score:       number;   // 0–1
  tier:        RiskTier;
  factors:     RiskFactors;
  modelVersion: string;
}

const FACTOR_WEIGHTS: Record<keyof RiskFactors, number> = {
  attendance:  0.25,
  grades:      0.30,
  submissions: 0.30,
  engagement:  0.15,
};

/**
 * Tier cutoffs applied to the rounded [0, 1] risk score. Intentionally
 * sensitive — this is an early-warning model, so a single seriously-troubled
 * factor should surface as medium/high well before the student is critical.
 * Exported so tests assert against the same symbols the implementation uses.
 */
export const TIER_THRESHOLDS = {
  critical: 0.70,
  high:     0.35,
  medium:   0.15,
} as const;

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Deterministic risk score from real signals. Each factor is a [0, 1] risk
 * contribution; the overall score is a weighted sum capped at 1.0.
 *
 * Thresholds are calibrated for high-school weekly cadences:
 *   - Attendance below 90% starts contributing risk; 70% maxes it out.
 *   - Grades below 75% start contributing; 45% maxes it out.
 *   - Submissions: each missed = 0.15, each late = 0.05, capped at 1.
 *   - Engagement: linear on (10 − loginDaysLast14)/10.
 */
export function scoreRisk(signals: RiskSignals): RiskScore {
  const factors: RiskFactors = {
    attendance:  clamp01((90 - signals.attendancePct) / 20),
    grades:      clamp01((75 - signals.avgGrade)      / 30),
    submissions: clamp01(signals.missedAssignments * 0.15 + signals.lateSubmissions * 0.05),
    engagement:  clamp01((10 - signals.loginDaysLast14) / 10),
  };

  const score = clamp01(
    factors.attendance  * FACTOR_WEIGHTS.attendance  +
    factors.grades      * FACTOR_WEIGHTS.grades      +
    factors.submissions * FACTOR_WEIGHTS.submissions +
    factors.engagement  * FACTOR_WEIGHTS.engagement,
  );

  // Tier from the rounded score so factor arithmetic at a boundary (e.g. a
  // single grade factor of 0.5 → 0.149999…) lands on the intended tier rather
  // than tripping over floating-point error. Thresholds live in TIER_THRESHOLDS.
  const rounded = round2(score);
  let tier: RiskTier = 'low';
  if (rounded >= TIER_THRESHOLDS.critical) tier = 'critical';
  else if (rounded >= TIER_THRESHOLDS.high) tier = 'high';
  else if (rounded >= TIER_THRESHOLDS.medium) tier = 'medium';

  return {
    score:       rounded,
    tier,
    factors:     {
      attendance:  round2(factors.attendance),
      grades:      round2(factors.grades),
      submissions: round2(factors.submissions),
      engagement:  round2(factors.engagement),
    },
    modelVersion: MODEL_VERSION,
  };
}

// ─── Recommendations (Claude with safe fallback) ─────────────────────────────

const ClaudeRecommendationsSchema = z.object({
  recommendations: z.array(z.string().min(10).max(500)).min(1).max(5),
});

const FALLBACK_RECOMMENDATIONS: Record<RiskTier, string[]> = {
  low: [
    'Continue current support and reinforce study habits.',
    'Schedule a monthly check-in to celebrate progress.',
  ],
  medium: [
    'Schedule a bi-weekly check-in to review upcoming assignments.',
    'Connect the student with a peer study group or tutoring resource.',
    'Send weekly assignment-reminder digests to the family.',
  ],
  high: [
    'Schedule a weekly counselor check-in.',
    'Refer the student to subject-specific tutoring.',
    'Notify all teachers; coordinate a unified support plan.',
  ],
  critical: [
    'Schedule an urgent meeting with the student, family, and counselor.',
    'Coordinate a wraparound team across teachers, counselor, and admin.',
    'Evaluate whether IEP or 504 supports may be appropriate.',
  ],
};

/**
 * Generate concrete intervention actions for a given risk tier. Calls
 * Anthropic when configured; falls back to deterministic recommendations
 * otherwise. Output is zod-validated; on any validation failure returns
 * the deterministic fallback rather than persisting hallucinated text.
 */
export async function generateRecommendations(
  signals: RiskSignals,
  score: RiskScore,
): Promise<string[]> {
  if (!isAIEnabled()) {
    return FALLBACK_RECOMMENDATIONS[score.tier];
  }

  try {
    const client = await getAnthropicClient();
    const userMessage = `A student's academic risk has been computed deterministically from real data:

- Risk tier: ${score.tier}
- Overall score: ${score.score}
- Factors: ${JSON.stringify(score.factors)}
- Signals: ${JSON.stringify(signals)}

Suggest 3 concrete intervention actions tailored to this profile.
Respond with valid JSON only, no markdown fences:
{ "recommendations": ["...", "...", "..."] }`;

    const response = await client.messages.create({
      model: AI_MODEL,
      max_tokens: MAX_TOKENS.risk,
      system: [
        {
          type: 'text',
          text: 'You generate concrete academic intervention recommendations for school counselors. You never invent student data; you only respond to the data provided. You return JSON exactly as instructed, with no markdown fences.',
          cache_control: { type: 'ephemeral' },
        } as never,
      ],
      messages: [{ role: 'user', content: userMessage }],
    });

    const content = response.content[0];
    if (content.type !== 'text') {
      return FALLBACK_RECOMMENDATIONS[score.tier];
    }
    const parsed = ClaudeRecommendationsSchema.parse(JSON.parse(content.text.trim()));
    return parsed.recommendations;
  } catch (err) {
    logger.warn('AI risk recommendations unavailable; using fallback', {
      error: err instanceof Error ? err.message : String(err),
      tier:  score.tier,
    });
    return FALLBACK_RECOMMENDATIONS[score.tier];
  }
}
