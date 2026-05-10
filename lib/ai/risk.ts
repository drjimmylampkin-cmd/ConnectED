import { db } from '@/lib/db';

export type DeterministicRisk = {
  score: number;
  tier: 'low' | 'medium' | 'high' | 'critical';
  factors: {
    attendance: number;
    grades: number;
    missingWork: number;
    lateSubmissions: number;
    engagement: number;
  };
  weights: Record<keyof DeterministicRisk['factors'], number>;
  evidence: Record<string, unknown>;
};

function clamp(value: number, min = 0, max = 1) {
  return Math.max(min, Math.min(max, value));
}

function tier(score: number): DeterministicRisk['tier'] {
  if (score >= 0.8) return 'critical';
  if (score >= 0.6) return 'high';
  if (score >= 0.35) return 'medium';
  return 'low';
}

export async function computeDeterministicRisk(schoolId: string, studentId: string): Promise<DeterministicRisk> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [attendance, grades, assignments, submissions, engagement] = await Promise.all([
    db.attendanceRecord.findMany({ where: { schoolId, studentId, date: { gte: since } }, select: { status: true } }),
    db.grade.findMany({ where: { schoolId, studentId }, select: { score: true, pointsPossible: true } }).catch(() => []),
    db.assignment.findMany({ where: { course: { schoolId, enrollments: { some: { studentId, status: 'ACTIVE' } } }, dueAt: { lt: new Date() }, isPublished: true }, select: { id: true } }),
    db.submission.findMany({ where: { studentId, assignment: { course: { schoolId } } }, select: { assignmentId: true, isLate: true, status: true } }),
    db.analyticsEvent.count({ where: { schoolId, userId: studentId, occurredAt: { gte: since } } }),
  ]);

  const absent = attendance.filter((r) => ['ABSENT', 'EXCUSED'].includes(r.status)).length;
  const attendanceFactor = attendance.length ? absent / attendance.length : 0;
  const gradePct = grades.length
    ? grades.reduce((sum, grade) => sum + Number(grade.score) / Math.max(Number(grade.pointsPossible), 1), 0) / grades.length
    : 0.75;
  const gradesFactor = clamp(1 - gradePct);
  const submittedIds = new Set(submissions.map((submission) => submission.assignmentId));
  const missingCount = assignments.filter((assignment) => !submittedIds.has(assignment.id)).length;
  const missingWork = assignments.length ? missingCount / assignments.length : 0;
  const lateCount = submissions.filter((submission) => submission.isLate || submission.status === 'LATE').length;
  const lateSubmissions = submissions.length ? lateCount / submissions.length : 0;
  const engagementFactor = clamp(1 - engagement / 20);
  const weights = { attendance: 0.25, grades: 0.3, missingWork: 0.25, lateSubmissions: 0.1, engagement: 0.1 };
  const factors = { attendance: attendanceFactor, grades: gradesFactor, missingWork, lateSubmissions, engagement: engagementFactor };
  const score = Number(Object.entries(factors).reduce((sum, [key, value]) => sum + value * weights[key as keyof typeof weights], 0).toFixed(4));

  return {
    score,
    tier: tier(score),
    factors,
    weights,
    evidence: { attendanceRecords: attendance.length, absent, grades: grades.length, assignmentsDue: assignments.length, missingCount, submissions: submissions.length, lateCount, engagementEvents30d: engagement },
  };
}
