import { db } from '@/lib/db';
import { buildProvenance } from './provenance';
import type { EngineResult, Insight } from './insight-types';

export interface AcademicIntelligenceInput {
  schoolId: string;
  studentId?: string;
  courseId?: string;
}

export interface AcademicStudentSignal {
  studentId: string;
  studentName: string;
  gradeLevel: number | null;
  gpa: number | null;
  attendanceRate: number;
  missingSubmissions: number;
  lateSubmissions: number;
  averageScore: number | null;
  riskScore: number;
  riskTier: 'low' | 'medium' | 'high' | 'critical';
}

export interface AcademicMetrics {
  studentsAnalyzed: number;
  highRiskStudents: number;
  criticalRiskStudents: number;
  averageAttendanceRate: number;
  averageSubmissionCompletionRate: number;
  studentSignals: AcademicStudentSignal[];
}

const PRESENT_STATUSES = new Set(['PRESENT', 'LATE', 'REMOTE']);
const SUBMITTED_STATUSES = new Set(['SUBMITTED', 'LATE', 'GRADED', 'RETURNED', 'EXCUSED']);

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 100;
  return Math.round((numerator / denominator) * 10000) / 100;
}

function tier(score: number): AcademicStudentSignal['riskTier'] {
  if (score >= 0.85) return 'critical';
  if (score >= 0.65) return 'high';
  if (score >= 0.35) return 'medium';
  return 'low';
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

type SubmissionRow = {
  studentId: string;
  status: string;
  isLate: boolean;
  score: unknown;
  assignment: { pointsPossible: unknown };
};

type AttendanceRow = { studentId: string; status: string };

export async function runAcademicIntelligenceEngine(
  input: AcademicIntelligenceInput,
): Promise<EngineResult<AcademicMetrics>> {
  const { schoolId, studentId, courseId } = input;

  // Students hang off StudentProfile (which owns enrollments + risk scores);
  // the User model has no direct enrollments/attendance relations.
  const profiles = await db.studentProfile.findMany({
    where: {
      userId: studentId ?? undefined,
      user: {
        schools: { some: { schoolId, isActive: true } },
        userRoles: { some: { schoolId, role: { name: 'student' } } },
      },
      ...(courseId ? { enrollments: { some: { courseId, status: 'ACTIVE' } } } : {}),
    },
    select: {
      userId: true,
      gradeLevel: true,
      gpa: true,
      user: { select: { firstName: true, lastName: true } },
      riskScores: {
        where: { schoolId },
        orderBy: { computedAt: 'desc' },
        take: 1,
        select: { score: true },
      },
    },
  });

  const studentIds = profiles.map((p) => p.userId);

  const [submissions, attendance]: [SubmissionRow[], AttendanceRow[]] =
    studentIds.length === 0
      ? [[], []]
      : await Promise.all([
          db.submission.findMany({
            where: {
              studentId: { in: studentIds },
              assignment: { course: { schoolId, ...(courseId ? { id: courseId } : {}) } },
            },
            select: {
              studentId: true,
              status: true,
              isLate: true,
              score: true,
              assignment: { select: { pointsPossible: true } },
            },
          }),
          db.attendanceRecord.findMany({
            where: { schoolId, studentId: { in: studentIds }, ...(courseId ? { courseId } : {}) },
            select: { studentId: true, status: true },
          }),
        ]);

  const subsByStudent = new Map<string, SubmissionRow[]>();
  for (const s of submissions) {
    const list = subsByStudent.get(s.studentId) ?? [];
    list.push(s);
    subsByStudent.set(s.studentId, list);
  }

  const attByStudent = new Map<string, AttendanceRow[]>();
  for (const a of attendance) {
    const list = attByStudent.get(a.studentId) ?? [];
    list.push(a);
    attByStudent.set(a.studentId, list);
  }

  const studentSignals: AcademicStudentSignal[] = profiles.map((profile) => {
    const studentSubs = subsByStudent.get(profile.userId) ?? [];
    const studentAtt = attByStudent.get(profile.userId) ?? [];

    const present = studentAtt.filter((record) => PRESENT_STATUSES.has(record.status)).length;
    const attendanceRate = pct(present, studentAtt.length);

    const missingSubmissions = studentSubs.filter((s) => !SUBMITTED_STATUSES.has(s.status)).length;
    const lateSubmissions = studentSubs.filter((s) => s.isLate).length;

    const scored = studentSubs.filter(
      (s) => s.score != null && s.assignment.pointsPossible != null && Number(s.assignment.pointsPossible) > 0,
    );
    const averageScore =
      scored.length > 0
        ? Math.round(
            (scored.reduce((sum, s) => sum + Number(s.score) / Number(s.assignment.pointsPossible), 0) /
              scored.length) *
              10000,
          ) / 100
        : null;

    const persistedRisk = profile.riskScores[0]?.score;
    const computedRisk =
      persistedRisk != null
        ? Number(persistedRisk)
        : clamp01(
            ((100 - attendanceRate) / 100) * 0.35 +
              (missingSubmissions / Math.max(1, studentSubs.length)) * 0.35 +
              (lateSubmissions / Math.max(1, studentSubs.length)) * 0.15 +
              (averageScore == null ? 0.1 : Math.max(0, 70 - averageScore) / 70) * 0.15,
          );

    return {
      studentId: profile.userId,
      studentName: `${profile.user.firstName} ${profile.user.lastName}`,
      gradeLevel: profile.gradeLevel ?? null,
      gpa: profile.gpa == null ? null : Number(profile.gpa),
      attendanceRate,
      missingSubmissions,
      lateSubmissions,
      averageScore,
      riskScore: Math.round(computedRisk * 10000) / 10000,
      riskTier: tier(computedRisk),
    };
  });

  const averageAttendanceRate =
    studentSignals.length > 0
      ? Math.round(
          (studentSignals.reduce((sum, s) => sum + s.attendanceRate, 0) / studentSignals.length) * 100,
        ) / 100
      : 100;

  const completionRates = studentSignals.map((s) => {
    const totalProblemSubmissions = s.missingSubmissions + s.lateSubmissions;
    return totalProblemSubmissions === 0 ? 100 : Math.max(0, 100 - totalProblemSubmissions * 5);
  });

  const averageSubmissionCompletionRate =
    completionRates.length > 0
      ? Math.round((completionRates.reduce((sum, n) => sum + n, 0) / completionRates.length) * 100) / 100
      : 100;

  const insights: Insight[] = studentSignals
    .filter((s) => s.riskTier === 'high' || s.riskTier === 'critical')
    .slice(0, 25)
    .map((s) => ({
      type: 'student_academic_risk',
      title: `${s.studentName} needs academic intervention`,
      summary: `${s.studentName} is ${s.riskTier} risk with ${s.attendanceRate}% attendance, ${s.missingSubmissions} missing submissions, and ${s.lateSubmissions} late submissions.`,
      severity: s.riskTier === 'critical' ? 'critical' : 'warning',
      confidence: 0.9,
      subjectType: 'student',
      subjectId: s.studentId,
      evidence: [
        { id: `${s.studentId}:attendance`, type: 'metric', label: 'Attendance Rate', value: s.attendanceRate, weight: 0.35 },
        { id: `${s.studentId}:missing`, type: 'metric', label: 'Missing Submissions', value: s.missingSubmissions, weight: 0.35 },
        { id: `${s.studentId}:risk`, type: 'metric', label: 'Risk Score', value: s.riskScore, weight: 1 },
      ],
      recommendedActions: [
        {
          label: 'Assign AI tutoring support',
          actionType: 'intervention',
          priority: s.riskTier === 'critical' ? 'high' : 'medium',
          payload: { studentId: s.studentId },
        },
        {
          label: 'Notify counselor or advisor',
          actionType: 'message',
          priority: s.riskTier === 'critical' ? 'high' : 'medium',
          payload: { studentId: s.studentId },
        },
      ],
    }));

  return {
    metrics: {
      studentsAnalyzed: studentSignals.length,
      highRiskStudents: studentSignals.filter((s) => s.riskTier === 'high').length,
      criticalRiskStudents: studentSignals.filter((s) => s.riskTier === 'critical').length,
      averageAttendanceRate,
      averageSubmissionCompletionRate,
      studentSignals,
    },
    insights,
    provenance: buildProvenance({
      sourceType: 'deterministic_engine',
      engine: 'academic-intelligence-engine',
      evidenceCount: insights.reduce((sum, insight) => sum + insight.evidence.length, 0),
    }),
  };
}
