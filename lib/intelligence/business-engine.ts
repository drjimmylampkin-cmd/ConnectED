import { db } from '@/lib/db';
import { buildProvenance } from './provenance';
import type { EngineResult, Insight } from './insight-types';

export interface BusinessIntelligenceInput {
  schoolId: string;
  periodStart?: Date;
  periodEnd?: Date;
}

export interface BusinessMetrics {
  totalStudents: number;
  totalTeachers: number;
  totalCourses: number;
  activeEnrollments: number;
  averageCourseEnrollment: number;
  pendingSubmissions: number;
  attendanceRate: number;
  integrityFlags: {
    aiDetectionReports: number;
    plagiarismReports: number;
  };
  riskDistribution: Record<'low' | 'medium' | 'high' | 'critical', number>;
  topCoursesByRisk: Array<{
    courseId: string;
    title: string;
    riskCount: number;
  }>;
}

function pct(numerator: number, denominator: number): number {
  if (denominator <= 0) return 100;
  return Math.round((numerator / denominator) * 10000) / 100;
}

function riskTier(score: number): 'low' | 'medium' | 'high' | 'critical' {
  if (score >= 0.85) return 'critical';
  if (score >= 0.65) return 'high';
  if (score >= 0.35) return 'medium';
  return 'low';
}

export async function runBusinessIntelligenceEngine(
  input: BusinessIntelligenceInput,
): Promise<EngineResult<BusinessMetrics>> {
  const { schoolId } = input;

  const [
    students,
    teachers,
    courses,
    activeEnrollments,
    pendingSubmissions,
    attendanceRecords,
    aiDetectionReports,
    plagiarismReports,
    riskScores,
    coursesWithEnrollments,
  ] = await Promise.all([
    db.schoolUser.count({
      where: {
        schoolId,
        isActive: true,
        user: { userRoles: { some: { schoolId, role: { name: 'student' } } } },
      },
    }),
    db.schoolUser.count({
      where: {
        schoolId,
        isActive: true,
        user: { userRoles: { some: { schoolId, role: { name: 'teacher' } } } },
      },
    }),
    db.course.count({ where: { schoolId } }),
    db.enrollment.count({
      where: {
        status: 'ACTIVE',
        course: { schoolId },
      },
    }),
    db.submission.count({
      where: {
        status: { in: ['SUBMITTED', 'LATE'] },
        assignment: { course: { schoolId } },
      },
    }),
    db.attendanceRecord.findMany({
      where: { schoolId },
      select: { status: true },
    }),
    db.aIDetectionReport.count({ where: { schoolId } }),
    db.plagiarismReport.count({ where: { schoolId } }),
    db.riskScore.findMany({
      where: { schoolId },
      select: { score: true, studentId: true },
      orderBy: { computedAt: 'desc' },
    }),
    db.course.findMany({
      where: { schoolId },
      select: {
        id: true,
        title: true,
        enrollments: {
          select: {
            studentId: true,
            student: {
              select: {
                riskScores: {
                  where: { schoolId },
                  orderBy: { computedAt: 'desc' },
                  take: 1,
                  select: { score: true },
                },
              },
            },
          },
        },
      },
    }),
  ]);

  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  const present = attendanceRecords.filter((r) => presentStatuses.has(r.status)).length;
  const attendanceRate = pct(present, attendanceRecords.length);

  const riskDistribution: BusinessMetrics['riskDistribution'] = {
    low: 0,
    medium: 0,
    high: 0,
    critical: 0,
  };

  // De-duplicate to the most recent score per student (rows are ordered desc).
  const seenStudents = new Set<string>();
  for (const risk of riskScores) {
    if (seenStudents.has(risk.studentId)) continue;
    seenStudents.add(risk.studentId);
    riskDistribution[riskTier(Number(risk.score))]++;
  }

  const topCoursesByRisk = coursesWithEnrollments
    .map((course) => {
      const riskCount = course.enrollments.filter((enrollment) => {
        const score = enrollment.student.riskScores[0]?.score;
        return score != null && Number(score) >= 0.65;
      }).length;

      return {
        courseId: course.id,
        title: course.title,
        riskCount,
      };
    })
    .sort((a, b) => b.riskCount - a.riskCount)
    .slice(0, 10);

  const metrics: BusinessMetrics = {
    totalStudents: students,
    totalTeachers: teachers,
    totalCourses: courses,
    activeEnrollments,
    averageCourseEnrollment: courses > 0 ? Math.round((activeEnrollments / courses) * 100) / 100 : 0,
    pendingSubmissions,
    attendanceRate,
    integrityFlags: {
      aiDetectionReports,
      plagiarismReports,
    },
    riskDistribution,
    topCoursesByRisk,
  };

  const insights: Insight[] = [];

  if (attendanceRecords.length > 0 && attendanceRate < 90) {
    insights.push({
      type: 'attendance_risk',
      title: 'Attendance rate below target',
      summary: `Current attendance rate is ${attendanceRate}%, below the recommended 90% threshold.`,
      severity: attendanceRate < 85 ? 'critical' : 'warning',
      confidence: 0.95,
      evidence: [
        { id: 'attendance_rate', type: 'metric', label: 'Attendance Rate', value: attendanceRate, weight: 1 },
      ],
      recommendedActions: [
        {
          label: 'Review attendance by course and student cohort',
          actionType: 'review',
          priority: attendanceRate < 85 ? 'high' : 'medium',
        },
      ],
    });
  }

  if (pendingSubmissions > Math.max(25, teachers * 10)) {
    insights.push({
      type: 'grading_backlog',
      title: 'Submission grading backlog is elevated',
      summary: `${pendingSubmissions} submissions are pending grading or review.`,
      severity: 'warning',
      confidence: 0.9,
      evidence: [
        { id: 'pending_submissions', type: 'metric', label: 'Pending Submissions', value: pendingSubmissions },
      ],
      recommendedActions: [
        {
          label: 'Prioritize pending submissions by due date and risk tier',
          actionType: 'review',
          priority: 'medium',
        },
      ],
    });
  }

  if (riskDistribution.critical + riskDistribution.high > 0) {
    insights.push({
      type: 'student_risk_load',
      title: 'High-risk student caseload detected',
      summary: `${riskDistribution.critical} critical and ${riskDistribution.high} high-risk students currently need attention.`,
      severity: riskDistribution.critical > 0 ? 'critical' : 'warning',
      confidence: 0.92,
      evidence: [
        { id: 'risk_distribution', type: 'metric', label: 'Risk Distribution', value: riskDistribution },
      ],
      recommendedActions: [
        {
          label: 'Generate intervention list',
          actionType: 'intervention',
          priority: riskDistribution.critical > 0 ? 'high' : 'medium',
        },
      ],
    });
  }

  return {
    metrics,
    insights,
    provenance: buildProvenance({
      sourceType: 'deterministic_engine',
      engine: 'business-intelligence-engine',
      evidenceCount: insights.reduce((sum, insight) => sum + insight.evidence.length, 0),
    }),
  };
}
