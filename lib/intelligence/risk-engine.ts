import { db } from '@/lib/db';
import { logger } from '@/lib/logger';
import { buildProvenance, type IntelligenceProvenance } from './provenance';

export const RISK_ENGINE_MODEL_VERSION = 'intelligence-risk-engine-v1';

export interface RiskEngineInput {
  schoolId: string;
  studentId: string;
  /** Actor who triggered the computation — recorded in provenance, not persisted on RiskScore. */
  computedBy?: string;
}

export interface RiskEngineOutput {
  studentId: string;
  score: number;
  tier: 'low' | 'medium' | 'high' | 'critical';
  factors: {
    attendance: number;
    grades: number;
    submissions: number;
    integrity: number;
    engagement: number;
  };
  persisted: boolean;
  provenance: IntelligenceProvenance;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function tier(score: number): RiskEngineOutput['tier'] {
  if (score >= 0.85) return 'critical';
  if (score >= 0.65) return 'high';
  if (score >= 0.35) return 'medium';
  return 'low';
}

const PRESENT_STATUSES = new Set(['PRESENT', 'LATE', 'REMOTE']);
const SUBMITTED_STATUSES = new Set(['SUBMITTED', 'LATE', 'GRADED', 'RETURNED', 'EXCUSED']);

export async function computeStudentRisk(input: RiskEngineInput): Promise<RiskEngineOutput> {
  const [attendance, submissions, integrityFlags, events] = await Promise.all([
    db.attendanceRecord.findMany({
      where: { schoolId: input.schoolId, studentId: input.studentId },
      select: { status: true },
    }),
    db.submission.findMany({
      where: {
        studentId: input.studentId,
        assignment: { course: { schoolId: input.schoolId } },
      },
      select: {
        status: true,
        isLate: true,
        score: true,
        assignment: { select: { pointsPossible: true } },
      },
    }),
    db.aIDetectionReport.count({
      where: { schoolId: input.schoolId, studentId: input.studentId },
    }),
    db.analyticsEvent.count({
      where: {
        schoolId: input.schoolId,
        userId: input.studentId,
        occurredAt: { gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14) },
      },
    }),
  ]);

  const attendanceRate =
    attendance.length === 0
      ? 1
      : attendance.filter((r) => PRESENT_STATUSES.has(r.status)).length / attendance.length;

  const missingRate =
    submissions.length === 0
      ? 0
      : submissions.filter((s) => !SUBMITTED_STATUSES.has(s.status)).length / submissions.length;

  const lateRate =
    submissions.length === 0 ? 0 : submissions.filter((s) => s.isLate).length / submissions.length;

  const scored = submissions.filter(
    (s) => s.score != null && s.assignment.pointsPossible != null && Number(s.assignment.pointsPossible) > 0,
  );
  const gradeRate =
    scored.length === 0
      ? 1
      : scored.reduce((sum, s) => sum + Number(s.score) / Number(s.assignment.pointsPossible), 0) / scored.length;

  const engagementRisk = clamp01(1 - Math.min(events / 10, 1));

  const factors = {
    attendance: clamp01(1 - attendanceRate),
    grades: clamp01(1 - gradeRate),
    submissions: clamp01(missingRate * 0.75 + lateRate * 0.25),
    integrity: clamp01(integrityFlags / 5),
    engagement: engagementRisk,
  };

  const score = clamp01(
    factors.attendance * 0.25 +
      factors.grades * 0.25 +
      factors.submissions * 0.25 +
      factors.integrity * 0.15 +
      factors.engagement * 0.1,
  );

  const roundedScore = Math.round(score * 10000) / 10000;
  const riskTier = tier(roundedScore);

  // RiskScore.studentId is a FK to StudentProfile.userId, so persistence is
  // skipped (not failed) for users without a student profile.
  let persisted = false;
  try {
    await db.riskScore.create({
      data: {
        schoolId: input.schoolId,
        studentId: input.studentId,
        score: roundedScore,
        tier: riskTier,
        factors,
        modelVersion: RISK_ENGINE_MODEL_VERSION,
      },
    });
    persisted = true;
  } catch (error) {
    logger.warn('RiskScore persistence skipped', {
      studentId: input.studentId,
      error: error instanceof Error ? error.message : String(error),
    });
  }

  return {
    studentId: input.studentId,
    score: roundedScore,
    tier: riskTier,
    factors,
    persisted,
    provenance: buildProvenance({
      sourceType: 'deterministic_engine',
      engine: 'student-risk-engine',
      engineVersion: RISK_ENGINE_MODEL_VERSION,
      evidenceCount: 5,
      degraded: !persisted,
    }),
  };
}
