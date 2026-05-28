/**
 * Canonical grade computation. Use these helpers anywhere a submission's
 * raw score must be converted into a percent, late-penalty-adjusted
 * percent, or letter grade so the values shown across grading,
 * gradebook, and dashboard surfaces stay consistent.
 */

export interface GradeInput {
  score: number;
  maxScore: number;
  latePenaltyPct?: number | null;
  isLate?: boolean;
}

export interface ComputedGrade {
  rawPercent: number;
  adjustedPercent: number;
  letterGrade: string;
}

export function letterGrade(percent: number): string {
  if (Number.isNaN(percent)) return 'F';
  if (percent >= 97) return 'A+';
  if (percent >= 93) return 'A';
  if (percent >= 90) return 'A-';
  if (percent >= 87) return 'B+';
  if (percent >= 83) return 'B';
  if (percent >= 80) return 'B-';
  if (percent >= 77) return 'C+';
  if (percent >= 73) return 'C';
  if (percent >= 70) return 'C-';
  if (percent >= 67) return 'D+';
  if (percent >= 63) return 'D';
  if (percent >= 60) return 'D-';
  return 'F';
}

export function computeSubmissionGrade(input: GradeInput): ComputedGrade {
  if (!Number.isFinite(input.maxScore) || input.maxScore <= 0) {
    throw new Error('maxScore must be greater than 0');
  }
  if (!Number.isFinite(input.score)) {
    throw new Error('score must be a finite number');
  }

  const rawPercent = Math.round((input.score / input.maxScore) * 10000) / 100;
  const penalty = input.isLate ? Number(input.latePenaltyPct ?? 0) : 0;
  const adjustedPercent = Math.max(
    0,
    Math.round((rawPercent - penalty) * 100) / 100,
  );

  return {
    rawPercent,
    adjustedPercent,
    letterGrade: letterGrade(adjustedPercent),
  };
}
