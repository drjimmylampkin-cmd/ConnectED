import { db } from '@/lib/db';
import { buildProvenance, type IntelligenceProvenance } from '@/lib/intelligence/provenance';

export type MasteryLevel =
  | 'not_started'
  | 'developing'
  | 'approaching'
  | 'mastered'
  | 'exceeded';

export interface StandardMasteryGap {
  studentId: string;
  standardId: string;
  code: string;
  title: string;
  subject: string;
  gradeLevel: number;
  level: MasteryLevel | string;
  score: number | null;
  assessedAt: string;
  recommendation: string;
}

export interface StandardsMasteryResult {
  totalRecords: number;
  gapCount: number;
  gaps: StandardMasteryGap[];
  provenance: IntelligenceProvenance;
}

const WEAK_LEVELS = new Set<string>(['not_started', 'developing', 'approaching']);

function recommendationFor(level: string): string {
  switch (level) {
    case 'not_started':
      return 'Introduce prerequisite concept and assign foundational practice.';
    case 'developing':
      return 'Assign guided practice and short formative check.';
    case 'approaching':
    default:
      return 'Assign targeted review and mastery reassessment.';
  }
}

export async function analyzeStandardsMastery(input: {
  schoolId: string;
  studentId?: string;
  courseId?: string;
}): Promise<StandardsMasteryResult> {
  const records = await db.standardMastery.findMany({
    where: {
      schoolId: input.schoolId,
      studentId: input.studentId,
      courseId: input.courseId,
    },
    include: {
      standard: true,
    },
    orderBy: {
      assessedAt: 'desc',
    },
  });

  const gaps: StandardMasteryGap[] = records
    .filter((record) => WEAK_LEVELS.has(record.level))
    .map((record) => ({
      studentId: record.studentId,
      standardId: record.standardId,
      code: record.standard.code,
      title: record.standard.title,
      subject: record.standard.subject,
      gradeLevel: record.standard.gradeLevel,
      level: record.level,
      score: record.score == null ? null : Number(record.score),
      assessedAt: record.assessedAt.toISOString(),
      recommendation: recommendationFor(record.level),
    }));

  return {
    totalRecords: records.length,
    gapCount: gaps.length,
    gaps,
    provenance: buildProvenance({
      sourceType: 'deterministic_engine',
      engine: 'standards-mastery-engine',
      evidenceCount: gaps.length,
    }),
  };
}
