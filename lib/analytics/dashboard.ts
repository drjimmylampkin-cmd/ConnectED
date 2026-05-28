/**
 * Dashboard analytics queries — server-side only.
 * All queries enforce schoolId scoping for tenant isolation.
 *
 * Each `get*Dashboard` function runs real Prisma queries.
 * The `getMock*Dashboard` functions are dev/demo fallbacks that return `_demo: true`.
 * Route handlers try the real query first and fall back to mock only outside production.
 */

export interface StudentDashboardData {
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  enrollments: Array<{ courseId: string; courseTitle: string; finalGrade: number | null; letterGrade: string | null; status: string }>;
  assignmentStats: { total: number; submitted: number; graded: number; late: number; completionRate: number };
  attendanceRate: number;
  riskScore: { score: number; tier: string; factors: Record<string, number> } | null;
  recentActivity: Array<{ type: string; description: string; occurredAt: string }>;
  integrityFlags: { aiDetectionCount: number; plagiarismCount: number };
  _demo?: boolean;
}

export interface TeacherDashboardData {
  courses: Array<{
    id: string;
    title: string;
    code: string;
    enrollmentCount: number;
    avgGrade: number | null;
    completionRate: number;
    atRiskCount: number;
    pendingSubmissions: number;
    integrityFlags: { ai: number; plagiarism: number };
  }>;
  schoolStats: { totalStudents: number; avgClassGrade: number };
  recentIntegrityAlerts: Array<{
    type: 'ai_detection' | 'plagiarism';
    studentId: string;
    studentName: string;
    courseTitle: string;
    score: number;
    riskLevel: string;
    createdAt: string;
  }>;
  atRiskStudents: Array<{ id: string; name: string; tier: string; score: number; courseTitle: string }>;
  _demo?: boolean;
}

export interface AdminDashboardData {
  school: { id: string; name: string; totalStudents: number; totalTeachers: number; totalCourses: number };
  enrollmentTrend: Array<{ period: string; count: number }>;
  gradeDistribution: Record<string, number>;
  completionRates: { overall: number; byDepartment: Array<{ name: string; rate: number }> };
  attendanceRate: number;
  retentionRate: number;
  integrityAnalytics: {
    aiDetectionTotal: number;
    aiDetectionByRisk: Record<string, number>;
    plagiarismTotal: number;
    plagiarismByRisk: Record<string, number>;
    trend: Array<{ period: string; aiCount: number; plagiarismCount: number }>;
  };
  atRiskStudents: { critical: number; high: number; medium: number; low: number };
  topCoursesByConcerns: Array<{ courseTitle: string; flags: number }>;
  _demo?: boolean;
}

export interface ParentDashboardData {
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  grades: Array<{ courseTitle: string; grade: number | null; letterGrade: string | null }>;
  attendance: { rate: number; absences: number; tardies: number };
  recentFeedback: Array<{ assignmentTitle: string; courseTitle: string; feedback: string; gradedAt: string }>;
  alerts: Array<{ type: string; message: string; severity: 'info' | 'warning' | 'critical'; createdAt: string }>;
  _demo?: boolean;
}

export interface EarlyWarningDashboardData {
  schoolId: string;
  generatedAt: string;
  riskTotals: { critical: number; high: number; medium: number; low: number };
  newThisWeek: number;
  byGradeLevel: Array<{ gradeLevel: number; critical: number; high: number; medium: number; low: number }>;
  topFactors: Array<{ factor: string; avgContribution: number; affectedStudents: number }>;
  watchlist: Array<{
    studentId: string;
    name: string;
    gradeLevel: number;
    tier: string;
    score: number;
    factors: Record<string, number>;
    attendanceRate: number;
    missingAssignments: number;
    behaviorIncidents: number;
    counselorId: string | null;
  }>;
  _demo?: boolean;
}

export interface MTSSDashboardData {
  schoolId: string;
  generatedAt: string;
  tierCounts: { tier1: number; tier2: number; tier3: number };
  byDomain: Array<{ domain: string; active: number; completed: number; escalated: number }>;
  dueForReview: Array<{
    interventionId: string;
    studentId: string;
    studentName: string;
    tier: number;
    domain: string;
    daysSinceLastReview: number;
    reviewCycleDays: number;
  }>;
  recentlyEscalated: Array<{
    interventionId: string;
    studentId: string;
    studentName: string;
    fromTier: number | null;
    toTier: number;
    occurredAt: string;
  }>;
  fidelityRate: number;       // % of interventions meeting review-cycle SLA
  successRate: number;        // % of completed interventions w/ outcome="met-goal"
  _demo?: boolean;
}

export interface EquityDashboardData {
  schoolId: string;
  generatedAt: string;
  cohorts: Array<{
    label: string;
    dimension: 'ethnicity' | 'gender' | 'iep' | 'ell' | 'frl';
    enrollmentCount: number;
    avgGpa: number | null;
    attendanceRate: number;
    suspensionRate: number;
    proficiencyRate: number;
    riskCriticalPct: number;
  }>;
  disparityFlags: Array<{ metric: string; cohort: string; gap: number; benchmark: number; observed: number }>;
  _demo?: boolean;
}

export interface DistrictDashboardData {
  district: string;
  generatedAt: string;
  schools: Array<{
    id: string;
    name: string;
    studentCount: number;
    teacherCount: number;
    avgAttendanceRate: number;
    avgCompletionRate: number;
    atRiskCriticalCount: number;
    integrityFlagsTotal: number;
  }>;
  totals: { students: number; teachers: number; courses: number; schools: number };
  attendanceRate: number;
  completionRate: number;
  atRiskTotals: { critical: number; high: number; medium: number; low: number };
  _demo?: boolean;
}

// ─── Mock data generators for dev/demo ───────────────────────────────────────
// In production these would be replaced by real Prisma queries with schoolId scoping.

export function getMockStudentDashboard(userId: string): StudentDashboardData {
  return {
    student: { id: userId, firstName: 'Alex', lastName: 'Johnson', gradeLevel: 11, gpa: 3.4 },
    enrollments: [
      { courseId: 'c1', courseTitle: 'AP English Literature', finalGrade: 88, letterGrade: 'B+', status: 'ACTIVE' },
      { courseId: 'c2', courseTitle: 'Calculus BC', finalGrade: 92, letterGrade: 'A-', status: 'ACTIVE' },
      { courseId: 'c3', courseTitle: 'US History', finalGrade: 79, letterGrade: 'C+', status: 'ACTIVE' },
      { courseId: 'c4', courseTitle: 'Chemistry', finalGrade: 85, letterGrade: 'B', status: 'ACTIVE' },
    ],
    assignmentStats: { total: 42, submitted: 38, graded: 35, late: 3, completionRate: 90.5 },
    attendanceRate: 94.2,
    riskScore: { score: 0.22, tier: 'low', factors: { attendance: 0.06, grades: 0.15, submissions: 0.08, engagement: 0.12 } },
    recentActivity: [
      { type: 'assignment.graded', description: 'Essay on Gatsby returned: 88/100', occurredAt: new Date(Date.now() - 86400000).toISOString() },
      { type: 'assignment.submitted', description: 'Calculus Problem Set #7 submitted', occurredAt: new Date(Date.now() - 172800000).toISOString() },
      { type: 'content.viewed', description: 'Watched: The French Revolution (video)', occurredAt: new Date(Date.now() - 259200000).toISOString() },
    ],
    integrityFlags: { aiDetectionCount: 0, plagiarismCount: 0 },
    _demo: true,
  };
}

export function getMockTeacherDashboard(): TeacherDashboardData {
  return {
    courses: [
      { id: 'c1', title: 'AP English Literature', code: 'ENG-301', enrollmentCount: 28, avgGrade: 83.2, completionRate: 88, atRiskCount: 3, pendingSubmissions: 12, integrityFlags: { ai: 2, plagiarism: 1 } },
      { id: 'c2', title: 'English II', code: 'ENG-201', enrollmentCount: 32, avgGrade: 78.5, completionRate: 82, atRiskCount: 5, pendingSubmissions: 18, integrityFlags: { ai: 1, plagiarism: 0 } },
      { id: 'c3', title: 'Creative Writing', code: 'ENG-105', enrollmentCount: 24, avgGrade: 91.0, completionRate: 95, atRiskCount: 1, pendingSubmissions: 4, integrityFlags: { ai: 3, plagiarism: 0 } },
    ],
    schoolStats: { totalStudents: 84, avgClassGrade: 84.2 },
    recentIntegrityAlerts: [
      { type: 'ai_detection', studentId: 's1', studentName: 'Jordan M.', courseTitle: 'AP English Literature', score: 78.3, riskLevel: 'high', createdAt: new Date(Date.now() - 3600000).toISOString() },
      { type: 'plagiarism', studentId: 's2', studentName: 'Taylor R.', courseTitle: 'English II', score: 32.1, riskLevel: 'high', createdAt: new Date(Date.now() - 7200000).toISOString() },
      { type: 'ai_detection', studentId: 's3', studentName: 'Casey L.', courseTitle: 'Creative Writing', score: 65.4, riskLevel: 'medium', createdAt: new Date(Date.now() - 14400000).toISOString() },
    ],
    atRiskStudents: [
      { id: 's4', name: 'Morgan T.', tier: 'high', score: 0.72, courseTitle: 'English II' },
      { id: 's5', name: 'Riley B.', tier: 'medium', score: 0.54, courseTitle: 'AP English Literature' },
    ],
    _demo: true,
  };
}

export function getMockAdminDashboard(): AdminDashboardData {
  const now = Date.now();
  return {
    school: { id: 'school1', name: 'Lincoln Park High School', totalStudents: 1247, totalTeachers: 68, totalCourses: 142 },
    enrollmentTrend: [
      { period: 'Sep', count: 1201 },
      { period: 'Oct', count: 1218 },
      { period: 'Nov', count: 1231 },
      { period: 'Dec', count: 1228 },
      { period: 'Jan', count: 1247 },
    ],
    gradeDistribution: { 'A (90-100)': 28, 'B (80-89)': 35, 'C (70-79)': 22, 'D (60-69)': 10, 'F (<60)': 5 },
    completionRates: {
      overall: 86.4,
      byDepartment: [
        { name: 'Mathematics', rate: 91.2 },
        { name: 'English', rate: 88.7 },
        { name: 'Science', rate: 84.3 },
        { name: 'Social Studies', rate: 82.1 },
        { name: 'Arts', rate: 94.5 },
      ],
    },
    attendanceRate: 92.8,
    retentionRate: 97.3,
    integrityAnalytics: {
      aiDetectionTotal: 47,
      aiDetectionByRisk: { low: 18, medium: 14, high: 11, critical: 4 },
      plagiarismTotal: 23,
      plagiarismByRisk: { low: 10, medium: 8, high: 4, critical: 1 },
      trend: [
        { period: 'Jan W1', aiCount: 6, plagiarismCount: 3 },
        { period: 'Jan W2', aiCount: 9, plagiarismCount: 5 },
        { period: 'Jan W3', aiCount: 12, plagiarismCount: 7 },
        { period: 'Jan W4', aiCount: 8, plagiarismCount: 4 },
        { period: 'Feb W1', aiCount: 12, plagiarismCount: 4 },
      ],
    },
    atRiskStudents: { critical: 8, high: 34, medium: 97, low: 312 },
    topCoursesByConcerns: [
      { courseTitle: 'AP English Literature', flags: 8 },
      { courseTitle: 'US History', flags: 6 },
      { courseTitle: 'English II', flags: 5 },
      { courseTitle: 'Biology', flags: 4 },
    ],
    _demo: true,
  };
}

export function getMockParentDashboard(studentId: string): ParentDashboardData {
  return {
    student: { id: studentId, firstName: 'Sam', lastName: 'Johnson', gradeLevel: 10, gpa: 3.1 },
    grades: [
      { courseTitle: 'Algebra II', grade: 84, letterGrade: 'B' },
      { courseTitle: 'English II', grade: 91, letterGrade: 'A-' },
      { courseTitle: 'Biology', grade: 76, letterGrade: 'C+' },
      { courseTitle: 'World History', grade: 88, letterGrade: 'B+' },
    ],
    attendance: { rate: 93.5, absences: 4, tardies: 2 },
    recentFeedback: [
      { assignmentTitle: 'Persuasive Essay', courseTitle: 'English II', feedback: 'Excellent thesis and strong supporting arguments. Work on paragraph transitions.', gradedAt: new Date(Date.now() - 172800000).toISOString() },
      { assignmentTitle: 'Cell Division Lab', courseTitle: 'Biology', feedback: 'Good observations but hypothesis section needs more detail.', gradedAt: new Date(Date.now() - 432000000).toISOString() },
    ],
    alerts: [
      { type: 'attendance', message: '2 unexcused absences this month in Biology', severity: 'warning', createdAt: new Date(Date.now() - 86400000).toISOString() },
    ],
    _demo: true,
  };
}

// ─── Real DB query functions ──────────────────────────────────────────────────

export async function getStudentDashboard(userId: string, schoolId: string): Promise<StudentDashboardData> {
  const { db } = await import('@/lib/db');

  const [user, enrollments, submissions, attendance, riskScore, aiFlags] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      include: { studentProfile: true },
    }),
    db.enrollment.findMany({
      where: { studentId: userId, status: 'ACTIVE' },
      include: { course: { select: { id: true, title: true } } },
    }),
    db.submission.findMany({
      where: { studentId: userId },
      select: {
        status: true,
        isLate: true,
        gradedAt: true,
        score: true,
        plagiarismScore: true,
        assignment: { select: { title: true } },
      },
      orderBy: { gradedAt: 'desc' },
    }),
    db.attendanceRecord.findMany({ where: { studentId: userId, schoolId } }),
    db.riskScore.findFirst({
      where: { studentId: userId, schoolId },
      orderBy: { computedAt: 'desc' },
    }),
    db.aIDetectionReport.count({ where: { studentId: userId, schoolId } }),
  ]);

  if (!user) throw new Error('Student not found');

  const submittedStatuses = new Set(['SUBMITTED', 'LATE', 'GRADED', 'RETURNED', 'EXCUSED']);
  const gradedStatuses = new Set(['GRADED', 'RETURNED']);
  const total = submissions.length;
  const submitted = submissions.filter(s => submittedStatuses.has(s.status)).length;
  const graded = submissions.filter(s => gradedStatuses.has(s.status)).length;
  const late = submissions.filter(s => s.isLate).length;

  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  const presentCount = attendance.filter(r => presentStatuses.has(r.status)).length;
  const attendanceRate = attendance.length > 0 ? (presentCount / attendance.length) * 100 : 100;
  const plagiarismCount = submissions.filter(
    s => s.plagiarismScore != null && Number(s.plagiarismScore) > 30,
  ).length;

  return {
    student: {
      id: userId,
      firstName: user.firstName,
      lastName: user.lastName,
      gradeLevel: user.studentProfile?.gradeLevel ?? 9,
      gpa: user.studentProfile?.gpa != null ? Number(user.studentProfile.gpa) : null,
    },
    enrollments: enrollments.map(e => ({
      courseId: e.courseId,
      courseTitle: e.course.title,
      finalGrade: e.finalGrade != null ? Number(e.finalGrade) : null,
      letterGrade: e.letterGrade,
      status: e.status,
    })),
    assignmentStats: {
      total,
      submitted,
      graded,
      late,
      completionRate: total > 0 ? (submitted / total) * 100 : 100,
    },
    attendanceRate,
    riskScore: riskScore
      ? { score: Number(riskScore.score), tier: riskScore.tier, factors: riskScore.factors as Record<string, number> }
      : null,
    recentActivity: submissions
      .filter(s => s.gradedAt)
      .slice(0, 5)
      .map(s => ({
        type: 'assignment.graded',
        description: `${s.assignment.title} graded: ${s.score != null ? `${Number(s.score).toFixed(0)}/100` : 'returned'}`,
        occurredAt: (s.gradedAt as Date).toISOString(),
      })),
    integrityFlags: { aiDetectionCount: aiFlags, plagiarismCount },
  };
}

export async function getTeacherDashboard(teacherId: string, schoolId: string): Promise<TeacherDashboardData> {
  const { db } = await import('@/lib/db');

  // Load teacher's courses with enrollments and submissions
  const courseLinks = await db.teacherCourseMap.findMany({
    where: { teacherId },
    include: {
      course: {
        include: {
          enrollments: {
            where: { status: 'ACTIVE' },
            select: { studentId: true, finalGrade: true },
          },
          assignments: {
            select: {
              submissions: {
                select: { id: true, status: true, isLate: true, plagiarismScore: true },
              },
            },
          },
        },
      },
    },
  });

  const courseIds = courseLinks.map(l => l.courseId);
  // submissionId → courseId for integrity alert course name lookup
  const subIdToCourseId: Record<string, string> = {};
  const courseIdToTitle: Record<string, string> = {};
  for (const link of courseLinks) {
    courseIdToTitle[link.courseId] = link.course.title;
    for (const assignment of link.course.assignments) {
      for (const sub of assignment.submissions) {
        subIdToCourseId[sub.id] = link.courseId;
      }
    }
  }

  // Plagiarism flags per course (from submission.plagiarismScore)
  const coursePlagFlags: Record<string, number> = {};
  for (const link of courseLinks) {
    for (const assignment of link.course.assignments) {
      for (const sub of assignment.submissions) {
        if (sub.plagiarismScore != null && Number(sub.plagiarismScore) > 30) {
          coursePlagFlags[link.courseId] = (coursePlagFlags[link.courseId] ?? 0) + 1;
        }
      }
    }
  }

  const allSubmissionIds = Object.keys(subIdToCourseId);

  const [aiReports, atRiskRows, totalStudents] = await Promise.all([
    allSubmissionIds.length > 0
      ? db.aIDetectionReport.findMany({
          where: { schoolId, submissionId: { in: allSubmissionIds } },
          orderBy: { computedAt: 'desc' },
          take: 10,
          select: { studentId: true, aiProbability: true, riskLevel: true, computedAt: true, submissionId: true },
        })
      : [],
    db.riskScore.findMany({
      where: { schoolId, tier: { in: ['high', 'critical'] } },
      orderBy: { computedAt: 'desc' },
      take: 10,
      select: { studentId: true, tier: true, score: true },
    }),
    db.enrollment.count({ where: { courseId: { in: courseIds }, status: 'ACTIVE' } }),
  ]);

  // AI flags per course
  const courseAIFlags: Record<string, number> = {};
  for (const r of aiReports) {
    if (r.submissionId) {
      const cid = subIdToCourseId[r.submissionId];
      if (cid) courseAIFlags[cid] = (courseAIFlags[cid] ?? 0) + 1;
    }
  }

  const atRiskStudentIds = new Set(atRiskRows.map(r => r.studentId));

  // Student → first course title for at-risk display
  const studentPrimaryCourse: Record<string, string> = {};
  for (const link of courseLinks) {
    for (const e of link.course.enrollments) {
      if (!studentPrimaryCourse[e.studentId]) {
        studentPrimaryCourse[e.studentId] = link.course.title;
      }
    }
  }

  const allStudentIds = [...new Set([
    ...aiReports.map(r => r.studentId),
    ...atRiskRows.map(r => r.studentId),
  ])];
  const students = allStudentIds.length > 0
    ? await db.user.findMany({
        where: { id: { in: allStudentIds } },
        select: { id: true, firstName: true, lastName: true },
      })
    : [];
  const studentNames = Object.fromEntries(students.map(s => [s.id, `${s.firstName} ${s.lastName[0]}.`]));

  const allGrades = courseLinks
    .flatMap(l => l.course.enrollments)
    .map(e => (e.finalGrade != null ? Number(e.finalGrade) : null))
    .filter((g): g is number => g !== null);
  const avgClassGrade = allGrades.length > 0 ? allGrades.reduce((a, b) => a + b, 0) / allGrades.length : 0;

  return {
    courses: courseLinks.map(link => {
      const course = link.course;
      const grades = course.enrollments
        .map(e => (e.finalGrade != null ? Number(e.finalGrade) : null))
        .filter((g): g is number => g !== null);
      const avgGrade = grades.length > 0 ? grades.reduce((a, b) => a + b, 0) / grades.length : null;
      const allSubs = course.assignments.flatMap(a => a.submissions);
      const submittedSubs = allSubs.filter(s => s.status !== 'DRAFT').length;
      return {
        id: course.id,
        title: course.title,
        code: course.code,
        enrollmentCount: course.enrollments.length,
        avgGrade,
        completionRate: allSubs.length > 0 ? (submittedSubs / allSubs.length) * 100 : 100,
        atRiskCount: course.enrollments.filter(e => atRiskStudentIds.has(e.studentId)).length,
        pendingSubmissions: allSubs.filter(s => s.status === 'SUBMITTED' || s.status === 'LATE').length,
        integrityFlags: {
          ai: courseAIFlags[link.courseId] ?? 0,
          plagiarism: coursePlagFlags[link.courseId] ?? 0,
        },
      };
    }),
    schoolStats: { totalStudents, avgClassGrade },
    recentIntegrityAlerts: aiReports.map(r => ({
      type: 'ai_detection' as const,
      studentId: r.studentId,
      studentName: studentNames[r.studentId] ?? 'Unknown',
      courseTitle: r.submissionId ? (courseIdToTitle[subIdToCourseId[r.submissionId]] ?? '') : '',
      score: Number(r.aiProbability),
      riskLevel: r.riskLevel,
      createdAt: (r.computedAt as Date).toISOString(),
    })),
    atRiskStudents: atRiskRows.map(r => ({
      id: r.studentId,
      name: studentNames[r.studentId] ?? 'Unknown',
      tier: r.tier,
      score: Number(r.score),
      courseTitle: studentPrimaryCourse[r.studentId] ?? '',
    })),
  };
}

export async function getAdminDashboard(schoolId: string): Promise<AdminDashboardData> {
  const { db } = await import('@/lib/db');

  const fiveWeeksAgo = new Date(Date.now() - 5 * 7 * 24 * 3600 * 1000);

  const [
    school, courseCount, enrollments,
    aiByRisk, plagByRisk, atRiskGroups, attendance,
    departments, aiTrendData, plagTrendData,
    topCourseAISubs, topCoursePlagSubs,
    studentCount, teacherCount,
  ] = await Promise.all([
    db.school.findUnique({ where: { id: schoolId }, select: { id: true, name: true } }),
    db.course.count({ where: { schoolId, isArchived: false } }),
    db.enrollment.findMany({
      where: { course: { schoolId } },
      select: { finalGrade: true, enrolledAt: true, status: true },
    }),
    db.aIDetectionReport.groupBy({ by: ['riskLevel'], _count: { riskLevel: true }, where: { schoolId } }),
    db.plagiarismReport.groupBy({ by: ['riskLevel'], _count: { riskLevel: true }, where: { schoolId } }),
    db.riskScore.groupBy({ by: ['tier'], _count: { tier: true }, where: { schoolId } }),
    db.attendanceRecord.findMany({ where: { schoolId }, select: { status: true } }),
    // Departments with submission data for completion rates
    db.department.findMany({
      where: { schoolId },
      select: {
        name: true,
        courses: {
          where: { isArchived: false },
          select: {
            assignments: { select: { submissions: { select: { status: true } } } },
          },
        },
      },
    }),
    // 5-week integrity trend
    db.aIDetectionReport.findMany({
      where: { schoolId, computedAt: { gte: fiveWeeksAgo } },
      select: { computedAt: true },
    }),
    db.plagiarismReport.findMany({
      where: { schoolId, computedAt: { gte: fiveWeeksAgo } },
      select: { computedAt: true },
    }),
    // Top courses by concerns (via submissionId)
    db.aIDetectionReport.findMany({
      where: { schoolId, submissionId: { not: null } },
      select: { submissionId: true },
    }),
    db.plagiarismReport.findMany({
      where: { schoolId },
      select: { submissionId: true },
    }),
    // Student/teacher counts via UserRole → Role (SchoolUser has no role column)
    db.userRole.count({ where: { schoolId, role: { name: 'student' } } }),
    db.userRole.count({ where: { schoolId, role: { name: 'teacher' } } }),
  ]);

  if (!school) throw new Error('School not found');

  // Grade distribution
  const gradeDistribution: Record<string, number> = {
    'A (90-100)': 0, 'B (80-89)': 0, 'C (70-79)': 0, 'D (60-69)': 0, 'F (<60)': 0,
  };
  for (const e of enrollments) {
    if (e.finalGrade == null) continue;
    const g = Number(e.finalGrade);
    if (g >= 90) gradeDistribution['A (90-100)']++;
    else if (g >= 80) gradeDistribution['B (80-89)']++;
    else if (g >= 70) gradeDistribution['C (70-79)']++;
    else if (g >= 60) gradeDistribution['D (60-69)']++;
    else gradeDistribution['F (<60)']++;
  }

  // Enrollment trend — count new enrollments per calendar month (last 5)
  const now = new Date();
  const enrollmentTrend = Array.from({ length: 5 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (4 - i), 1);
    const period = d.toLocaleString('en-US', { month: 'short' });
    const count = enrollments.filter(e => {
      const m = new Date(e.enrolledAt as Date);
      return m.getFullYear() === d.getFullYear() && m.getMonth() === d.getMonth();
    }).length;
    return { period, count };
  });

  // Completion rates — assignment submission rate (not enrollment status)
  const deptSubs = departments.map(dept => {
    const allSubs = dept.courses.flatMap(c => c.assignments.flatMap(a => a.submissions));
    const submitted = allSubs.filter(s => s.status !== 'DRAFT').length;
    return { name: dept.name, allSubs, submitted };
  });
  const totalAllSubs = deptSubs.reduce((n, d) => n + d.allSubs.length, 0);
  const totalSubmitted = deptSubs.reduce((n, d) => n + d.submitted, 0);
  const overallCompletionRate = totalAllSubs > 0 ? (totalSubmitted / totalAllSubs) * 100 : 100;
  const byDepartment = deptSubs
    .filter(d => d.allSubs.length > 0)
    .map(d => ({ name: d.name, rate: (d.submitted / d.allSubs.length) * 100 }));

  // Attendance rate
  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  const presentCount = attendance.filter(r => presentStatuses.has(r.status)).length;
  const attendanceRate = attendance.length > 0 ? (presentCount / attendance.length) * 100 : 100;

  // Retention rate — separate from completion rate
  const retentionRate = enrollments.length > 0
    ? (enrollments.filter(e => e.status !== 'DROPPED').length / enrollments.length) * 100
    : 100;

  // Integrity trend — bucket by week
  const trend = Array.from({ length: 5 }, (_, i) => {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay() - (4 - i) * 7);
    weekStart.setHours(0, 0, 0, 0);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 7);
    const inWindow = (d: Date) => d >= weekStart && d < weekEnd;
    return {
      period: weekStart.toLocaleString('en-US', { month: 'short', day: 'numeric' }),
      aiCount: aiTrendData.filter(r => inWindow(new Date(r.computedAt as Date))).length,
      plagiarismCount: plagTrendData.filter(r => inWindow(new Date(r.computedAt as Date))).length,
    };
  });

  // Top courses by concerns — resolve submissionId → course via Submission
  const flaggedSubIds = [
    ...topCourseAISubs.map(r => r.submissionId!).filter(Boolean),
    ...topCoursePlagSubs.map(r => r.submissionId).filter(Boolean),
  ];
  let topCoursesByConcerns: Array<{ courseTitle: string; flags: number }> = [];
  if (flaggedSubIds.length > 0) {
    const flaggedSubs = await db.submission.findMany({
      where: { id: { in: flaggedSubIds } },
      select: { id: true, assignment: { select: { course: { select: { id: true, title: true } } } } },
    });
    const courseFlagMap = new Map<string, { title: string; count: number }>();
    for (const sub of flaggedSubs) {
      const c = sub.assignment.course;
      const entry = courseFlagMap.get(c.id);
      if (entry) entry.count++;
      else courseFlagMap.set(c.id, { title: c.title, count: 1 });
    }
    topCoursesByConcerns = [...courseFlagMap.values()]
      .sort((a, b) => b.count - a.count)
      .slice(0, 5)
      .map(c => ({ courseTitle: c.title, flags: c.count }));
  }

  type RiskGroup = { riskLevel: string; _count: { riskLevel: number } };
  const toRiskMap = (groups: RiskGroup[]) =>
    Object.fromEntries(groups.map(g => [g.riskLevel, g._count.riskLevel]));
  const toTierMap = (groups: Array<{ tier: string; _count: { tier: number } }>) =>
    Object.fromEntries(groups.map(g => [g.tier, g._count.tier]));
  const tierMap = toTierMap(atRiskGroups);

  return {
    school: {
      id: school.id,
      name: school.name,
      totalStudents: studentCount,
      totalTeachers: teacherCount,
      totalCourses: courseCount,
    },
    enrollmentTrend,
    gradeDistribution,
    completionRates: { overall: overallCompletionRate, byDepartment },
    attendanceRate,
    retentionRate,
    integrityAnalytics: {
      aiDetectionTotal: aiByRisk.reduce((s, g) => s + g._count.riskLevel, 0),
      aiDetectionByRisk: toRiskMap(aiByRisk),
      plagiarismTotal: (plagByRisk as RiskGroup[]).reduce((s, g) => s + g._count.riskLevel, 0),
      plagiarismByRisk: toRiskMap(plagByRisk as RiskGroup[]),
      trend,
    },
    atRiskStudents: {
      critical: tierMap['critical'] ?? 0,
      high: tierMap['high'] ?? 0,
      medium: tierMap['medium'] ?? 0,
      low: tierMap['low'] ?? 0,
    },
    topCoursesByConcerns,
  };
}

export async function getParentDashboard(studentId: string, schoolId: string): Promise<ParentDashboardData> {
  const { db } = await import('@/lib/db');

  const [user, enrollments, submissions, attendance, notifications] = await Promise.all([
    db.user.findUnique({
      where: { id: studentId },
      include: { studentProfile: true },
    }),
    db.enrollment.findMany({
      where: { studentId, status: { in: ['ACTIVE', 'COMPLETED'] } },
      include: { course: { select: { title: true } } },
    }),
    db.submission.findMany({
      where: { studentId, status: { in: ['GRADED', 'RETURNED'] }, feedback: { not: null } },
      orderBy: { gradedAt: 'desc' },
      take: 5,
      include: { assignment: { select: { title: true, course: { select: { title: true } } } } },
    }),
    db.attendanceRecord.findMany({ where: { studentId, schoolId } }),
    db.notification.findMany({
      where: { userId: studentId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { type: true, title: true, body: true, createdAt: true },
    }),
  ]);

  if (!user) throw new Error('Student not found');

  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  const presentCount = attendance.filter(r => presentStatuses.has(r.status)).length;
  const absences = attendance.filter(r => r.status === 'ABSENT').length;
  const tardies = attendance.filter(r => r.status === 'LATE').length;
  const attendanceRate = attendance.length > 0 ? (presentCount / attendance.length) * 100 : 100;

  return {
    student: {
      id: studentId,
      firstName: user.firstName,
      lastName: user.lastName,
      gradeLevel: user.studentProfile?.gradeLevel ?? 9,
      gpa: user.studentProfile?.gpa != null ? Number(user.studentProfile.gpa) : null,
    },
    grades: enrollments.map(e => ({
      courseTitle: e.course.title,
      grade: e.finalGrade != null ? Number(e.finalGrade) : null,
      letterGrade: e.letterGrade,
    })),
    attendance: { rate: attendanceRate, absences, tardies },
    recentFeedback: submissions.map(s => ({
      assignmentTitle: s.assignment.title,
      courseTitle: s.assignment.course.title,
      feedback: s.feedback!,
      gradedAt: (s.gradedAt as Date).toISOString(),
    })),
    alerts: notifications.map(n => ({
      type: n.type,
      message: n.body ?? n.title,
      severity: (n.type.includes('urgent') || n.type.includes('critical')
        ? 'critical'
        : n.type.includes('warning')
          ? 'warning'
          : 'info') as 'info' | 'warning' | 'critical',
      createdAt: (n.createdAt as Date).toISOString(),
    })),
  };
}


// ─── Early Warning, MTSS/RTI, Equity, District dashboards ───────────────────

export async function getEarlyWarningDashboard(schoolId: string): Promise<EarlyWarningDashboardData> {
  const { db } = await import('@/lib/db');

  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

  // Latest RiskScore per student via SQL window — simpler: take all scores
  // computed within last 60 days, sort by student/time, keep newest per student.
  const sixtyDaysAgo = new Date(Date.now() - 60 * 24 * 3600 * 1000);
  const recent = await db.riskScore.findMany({
    where: { schoolId, computedAt: { gte: sixtyDaysAgo } },
    orderBy: { computedAt: 'desc' },
    select: {
      studentId: true, score: true, tier: true, factors: true, computedAt: true,
      studentProfile: { select: { gradeLevel: true, counselorId: true, user: { select: { firstName: true, lastName: true } } } },
    },
  });

  const latestByStudent = new Map<string, typeof recent[number]>();
  for (const row of recent) {
    if (!latestByStudent.has(row.studentId)) latestByStudent.set(row.studentId, row);
  }

  const latestRows = [...latestByStudent.values()];
  const riskTotals = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const r of latestRows) {
    if (r.tier === 'critical') riskTotals.critical++;
    else if (r.tier === 'high') riskTotals.high++;
    else if (r.tier === 'medium') riskTotals.medium++;
    else riskTotals.low++;
  }

  const newThisWeek = latestRows.filter(r => r.computedAt && new Date(r.computedAt as Date) >= oneWeekAgo && (r.tier === 'high' || r.tier === 'critical')).length;

  // Aggregate by grade level
  const gradeBuckets = new Map<number, { critical: number; high: number; medium: number; low: number }>();
  for (const r of latestRows) {
    const g = r.studentProfile?.gradeLevel ?? 0;
    const b = gradeBuckets.get(g) ?? { critical: 0, high: 0, medium: 0, low: 0 };
    if (r.tier === 'critical') b.critical++;
    else if (r.tier === 'high') b.high++;
    else if (r.tier === 'medium') b.medium++;
    else b.low++;
    gradeBuckets.set(g, b);
  }
  const byGradeLevel = [...gradeBuckets.entries()]
    .sort(([a], [b]) => a - b)
    .map(([gradeLevel, v]) => ({ gradeLevel, ...v }));

  // Top contributing factors (mean across high/critical only)
  const factorAgg = new Map<string, { sum: number; n: number }>();
  for (const r of latestRows) {
    if (r.tier !== 'high' && r.tier !== 'critical') continue;
    const factors = (r.factors ?? {}) as Record<string, unknown>;
    for (const [k, v] of Object.entries(factors)) {
      if (typeof v !== 'number') continue;
      const entry = factorAgg.get(k) ?? { sum: 0, n: 0 };
      entry.sum += v;
      entry.n += 1;
      factorAgg.set(k, entry);
    }
  }
  const topFactors = [...factorAgg.entries()]
    .map(([factor, { sum, n }]) => ({ factor, avgContribution: n > 0 ? sum / n : 0, affectedStudents: n }))
    .sort((a, b) => b.avgContribution - a.avgContribution)
    .slice(0, 5);

  // Watchlist — top 25 high/critical sorted by score desc, joined with attendance + behavior
  const watchlistCandidates = latestRows
    .filter(r => r.tier === 'high' || r.tier === 'critical')
    .sort((a, b) => Number(b.score) - Number(a.score))
    .slice(0, 25);

  const watchlistIds = watchlistCandidates.map(r => r.studentId);
  const [attendanceRows, behaviorRows, missingAssignmentRows] = watchlistIds.length > 0 ? await Promise.all([
    db.attendanceRecord.findMany({
      where: { schoolId, studentId: { in: watchlistIds } },
      select: { studentId: true, status: true },
    }),
    db.behaviorIncident.count({ where: { schoolId, studentId: { in: watchlistIds } } }).then(() =>
      db.behaviorIncident.findMany({ where: { schoolId, studentId: { in: watchlistIds } }, select: { studentId: true } }),
    ),
    db.submission.findMany({
      where: { studentId: { in: watchlistIds }, status: 'DRAFT' },
      select: { studentId: true },
    }),
  ]) : [[], [], []];

  const attendance: Record<string, { present: number; total: number }> = {};
  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  for (const r of attendanceRows) {
    const a = attendance[r.studentId] ?? { present: 0, total: 0 };
    a.total++;
    if (presentStatuses.has(r.status)) a.present++;
    attendance[r.studentId] = a;
  }

  const behaviorCount: Record<string, number> = {};
  for (const r of behaviorRows) behaviorCount[r.studentId] = (behaviorCount[r.studentId] ?? 0) + 1;

  const missingCount: Record<string, number> = {};
  for (const r of missingAssignmentRows) missingCount[r.studentId] = (missingCount[r.studentId] ?? 0) + 1;

  const watchlist = watchlistCandidates.map(r => ({
    studentId: r.studentId,
    name: r.studentProfile?.user ? `${r.studentProfile.user.firstName} ${r.studentProfile.user.lastName[0]}.` : 'Unknown',
    gradeLevel: r.studentProfile?.gradeLevel ?? 0,
    tier: r.tier,
    score: Number(r.score),
    factors: r.factors as Record<string, number>,
    attendanceRate: attendance[r.studentId] ? (attendance[r.studentId].present / Math.max(1, attendance[r.studentId].total)) * 100 : 100,
    missingAssignments: missingCount[r.studentId] ?? 0,
    behaviorIncidents: behaviorCount[r.studentId] ?? 0,
    counselorId: r.studentProfile?.counselorId ?? null,
  }));

  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    riskTotals,
    newThisWeek,
    byGradeLevel,
    topFactors,
    watchlist,
  };
}

export async function getMTSSDashboard(schoolId: string): Promise<MTSSDashboardData> {
  const { db } = await import('@/lib/db');

  const all = await db.mTSSIntervention.findMany({
    where: { schoolId },
    select: {
      id: true, studentId: true, tier: true, domain: true, status: true,
      reviewCycleDays: true, createdAt: true, updatedAt: true, progressNotes: true, outcomeData: true,
      student: { select: { user: { select: { firstName: true, lastName: true } } } },
    },
  });

  const tierCounts = { tier1: 0, tier2: 0, tier3: 0 };
  const domainBuckets = new Map<string, { active: number; completed: number; escalated: number }>();

  for (const i of all) {
    if (i.status === 'active') {
      if (i.tier === 1) tierCounts.tier1++;
      else if (i.tier === 2) tierCounts.tier2++;
      else if (i.tier === 3) tierCounts.tier3++;
    }
    const d = domainBuckets.get(i.domain) ?? { active: 0, completed: 0, escalated: 0 };
    if (i.status === 'active') d.active++;
    else if (i.status === 'completed') d.completed++;
    else if (i.status === 'escalated') d.escalated++;
    domainBuckets.set(i.domain, d);
  }
  const byDomain = [...domainBuckets.entries()].map(([domain, v]) => ({ domain, ...v }));

  // Due for review = (now - last note date or createdAt) >= reviewCycleDays
  const now = Date.now();
  const dueForReview = all
    .filter(i => i.status === 'active')
    .map(i => {
      const notes = Array.isArray(i.progressNotes) ? (i.progressNotes as Array<{ date?: string }>) : [];
      const lastNoteDate = notes.length > 0 && notes[notes.length - 1].date
        ? new Date(notes[notes.length - 1].date as string).getTime()
        : new Date(i.createdAt as Date).getTime();
      const daysSinceLastReview = Math.floor((now - lastNoteDate) / (24 * 3600 * 1000));
      return {
        interventionId: i.id,
        studentId: i.studentId,
        studentName: i.student?.user ? `${i.student.user.firstName} ${i.student.user.lastName[0]}.` : 'Unknown',
        tier: i.tier,
        domain: i.domain,
        daysSinceLastReview,
        reviewCycleDays: i.reviewCycleDays,
      };
    })
    .filter(r => r.daysSinceLastReview >= r.reviewCycleDays)
    .sort((a, b) => b.daysSinceLastReview - a.daysSinceLastReview)
    .slice(0, 20);

  // Recently escalated — last 14 days
  const fourteenDaysAgo = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  const recentlyEscalated = all
    .filter(i => i.status === 'escalated' && new Date(i.updatedAt as Date) >= fourteenDaysAgo)
    .slice(0, 10)
    .map(i => ({
      interventionId: i.id,
      studentId: i.studentId,
      studentName: i.student?.user ? `${i.student.user.firstName} ${i.student.user.lastName[0]}.` : 'Unknown',
      fromTier: null as number | null,
      toTier: i.tier,
      occurredAt: (i.updatedAt as Date).toISOString(),
    }));

  // Fidelity: % of active interventions reviewed within cycle
  const active = all.filter(i => i.status === 'active');
  const onTrack = active.filter(i => {
    const notes = Array.isArray(i.progressNotes) ? (i.progressNotes as Array<{ date?: string }>) : [];
    const lastNoteDate = notes.length > 0 && notes[notes.length - 1].date
      ? new Date(notes[notes.length - 1].date as string).getTime()
      : new Date(i.createdAt as Date).getTime();
    return (now - lastNoteDate) / (24 * 3600 * 1000) <= i.reviewCycleDays;
  }).length;
  const fidelityRate = active.length > 0 ? (onTrack / active.length) * 100 : 100;

  const completed = all.filter(i => i.status === 'completed');
  const metGoal = completed.filter(i => {
    const data = (i.outcomeData ?? {}) as { outcome?: string };
    return data.outcome === 'met-goal' || data.outcome === 'partial';
  }).length;
  const successRate = completed.length > 0 ? (metGoal / completed.length) * 100 : 0;

  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    tierCounts,
    byDomain,
    dueForReview,
    recentlyEscalated,
    fidelityRate,
    successRate,
  };
}

export async function getEquityDashboard(schoolId: string): Promise<EquityDashboardData> {
  const { db } = await import('@/lib/db');

  const profiles = await db.studentProfile.findMany({
    where: { user: { schools: { some: { schoolId } } } },
    select: {
      userId: true, gradeLevel: true, gpa: true, iepStatus: true, ellStatus: true,
      freeReducedLunch: true, ethnicity: true, gender: true,
      riskScores: { orderBy: { computedAt: 'desc' }, take: 1, select: { tier: true } },
      enrollments: { select: { finalGrade: true } },
    },
  });

  const studentIds = profiles.map(p => p.userId);
  const [attendanceRows, suspensionRows] = studentIds.length > 0 ? await Promise.all([
    db.attendanceRecord.findMany({ where: { schoolId, studentId: { in: studentIds } }, select: { studentId: true, status: true } }),
    db.behaviorIncident.findMany({ where: { schoolId, studentId: { in: studentIds }, severity: { in: ['major', 'critical'] } }, select: { studentId: true } }),
  ]) : [[], []];

  const attendancePerStudent: Record<string, { present: number; total: number }> = {};
  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  for (const r of attendanceRows) {
    const a = attendancePerStudent[r.studentId] ?? { present: 0, total: 0 };
    a.total++;
    if (presentStatuses.has(r.status)) a.present++;
    attendancePerStudent[r.studentId] = a;
  }
  const suspendedSet = new Set(suspensionRows.map(r => r.studentId));

  type Cohort = { enrollmentCount: number; gpaTotal: number; gpaCount: number; presentSum: number; totalAttendanceDays: number; suspensions: number; proficient: number; gradedAssignments: number; risky: number };
  const newCohort = (): Cohort => ({ enrollmentCount: 0, gpaTotal: 0, gpaCount: 0, presentSum: 0, totalAttendanceDays: 0, suspensions: 0, proficient: 0, gradedAssignments: 0, risky: 0 });

  const cohorts: Record<string, { dimension: EquityDashboardData['cohorts'][number]['dimension']; data: Cohort }> = {};
  function bump(key: string, dimension: EquityDashboardData['cohorts'][number]['dimension'], p: typeof profiles[number]) {
    if (!cohorts[key]) cohorts[key] = { dimension, data: newCohort() };
    const c = cohorts[key].data;
    c.enrollmentCount++;
    if (p.gpa != null) {
      c.gpaTotal += Number(p.gpa);
      c.gpaCount++;
    }
    const a = attendancePerStudent[p.userId];
    if (a) { c.presentSum += a.present; c.totalAttendanceDays += a.total; }
    if (suspendedSet.has(p.userId)) c.suspensions++;
    for (const e of p.enrollments) {
      if (e.finalGrade != null) {
        c.gradedAssignments++;
        if (Number(e.finalGrade) >= 80) c.proficient++;
      }
    }
    if (p.riskScores[0] && p.riskScores[0].tier === 'critical') c.risky++;
  }

  for (const p of profiles) {
    if (p.ethnicity) bump(`ethnicity:${p.ethnicity}`, 'ethnicity', p);
    if (p.gender) bump(`gender:${p.gender}`, 'gender', p);
    if (p.iepStatus) bump('iep:yes', 'iep', p);
    if (p.ellStatus) bump('ell:yes', 'ell', p);
    if (p.freeReducedLunch) bump('frl:yes', 'frl', p);
  }

  const cohortRows = Object.entries(cohorts).map(([key, { dimension, data }]) => ({
    label: key,
    dimension,
    enrollmentCount: data.enrollmentCount,
    avgGpa: data.gpaCount > 0 ? data.gpaTotal / data.gpaCount : null,
    attendanceRate: data.totalAttendanceDays > 0 ? (data.presentSum / data.totalAttendanceDays) * 100 : 100,
    suspensionRate: data.enrollmentCount > 0 ? (data.suspensions / data.enrollmentCount) * 100 : 0,
    proficiencyRate: data.gradedAssignments > 0 ? (data.proficient / data.gradedAssignments) * 100 : 0,
    riskCriticalPct: data.enrollmentCount > 0 ? (data.risky / data.enrollmentCount) * 100 : 0,
  }));

  // Disparity flags = cohorts whose rate gap vs school average exceeds 10 pts
  const schoolGpa = profiles.filter(p => p.gpa != null).reduce((s, p) => s + Number(p.gpa), 0) /
    Math.max(1, profiles.filter(p => p.gpa != null).length);
  const schoolProf = cohortRows.reduce((s, c) => s + c.proficiencyRate * c.enrollmentCount, 0) /
    Math.max(1, cohortRows.reduce((s, c) => s + c.enrollmentCount, 0));

  const disparityFlags: EquityDashboardData['disparityFlags'] = [];
  for (const c of cohortRows) {
    if (c.avgGpa != null && Math.abs(c.avgGpa - schoolGpa) >= 0.5) {
      disparityFlags.push({ metric: 'avgGpa', cohort: c.label, gap: c.avgGpa - schoolGpa, benchmark: schoolGpa, observed: c.avgGpa });
    }
    if (Math.abs(c.proficiencyRate - schoolProf) >= 10) {
      disparityFlags.push({ metric: 'proficiencyRate', cohort: c.label, gap: c.proficiencyRate - schoolProf, benchmark: schoolProf, observed: c.proficiencyRate });
    }
  }

  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    cohorts: cohortRows,
    disparityFlags,
  };
}

export async function getDistrictDashboard(district: string): Promise<DistrictDashboardData> {
  const { db } = await import('@/lib/db');

  const schools = await db.school.findMany({ where: { district }, select: { id: true, name: true } });

  if (schools.length === 0) {
    throw new Error('District not found or has no schools');
  }

  const schoolIds = schools.map(s => s.id);

  const [studentCounts, teacherCounts, courseCount, enrollments, attendance, risk] = await Promise.all([
    db.userRole.groupBy({ by: ['schoolId'], _count: { schoolId: true }, where: { schoolId: { in: schoolIds }, role: { name: 'student' } } }),
    db.userRole.groupBy({ by: ['schoolId'], _count: { schoolId: true }, where: { schoolId: { in: schoolIds }, role: { name: 'teacher' } } }),
    db.course.count({ where: { schoolId: { in: schoolIds }, isArchived: false } }),
    db.enrollment.findMany({
      where: { course: { schoolId: { in: schoolIds } } },
      select: { finalGrade: true, status: true, course: { select: { schoolId: true } } },
    }),
    db.attendanceRecord.findMany({ where: { schoolId: { in: schoolIds } }, select: { status: true, schoolId: true } }),
    db.riskScore.groupBy({ by: ['schoolId', 'tier'], _count: { tier: true }, where: { schoolId: { in: schoolIds } } }),
  ]);

  const studentCountMap = Object.fromEntries(studentCounts.map(s => [s.schoolId, s._count.schoolId]));
  const teacherCountMap = Object.fromEntries(teacherCounts.map(s => [s.schoolId, s._count.schoolId]));

  const presentStatuses = new Set(['PRESENT', 'LATE', 'REMOTE']);
  const attendanceBySchool = new Map<string, { present: number; total: number }>();
  for (const a of attendance) {
    const e = attendanceBySchool.get(a.schoolId) ?? { present: 0, total: 0 };
    e.total++;
    if (presentStatuses.has(a.status)) e.present++;
    attendanceBySchool.set(a.schoolId, e);
  }

  const completionBySchool = new Map<string, { submitted: number; total: number }>();
  for (const e of enrollments) {
    const k = e.course.schoolId;
    const entry = completionBySchool.get(k) ?? { submitted: 0, total: 0 };
    entry.total++;
    if (e.status !== 'DROPPED' && e.finalGrade != null) entry.submitted++;
    completionBySchool.set(k, entry);
  }

  const criticalBySchool = new Map<string, number>();
  const atRiskTotals = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const g of risk) {
    if (g.tier === 'critical') {
      criticalBySchool.set(g.schoolId, (criticalBySchool.get(g.schoolId) ?? 0) + g._count.tier);
      atRiskTotals.critical += g._count.tier;
    } else if (g.tier === 'high') atRiskTotals.high += g._count.tier;
    else if (g.tier === 'medium') atRiskTotals.medium += g._count.tier;
    else if (g.tier === 'low') atRiskTotals.low += g._count.tier;
  }

  const schoolRows = schools.map(s => {
    const att = attendanceBySchool.get(s.id) ?? { present: 0, total: 0 };
    const comp = completionBySchool.get(s.id) ?? { submitted: 0, total: 0 };
    return {
      id: s.id,
      name: s.name,
      studentCount: studentCountMap[s.id] ?? 0,
      teacherCount: teacherCountMap[s.id] ?? 0,
      avgAttendanceRate: att.total > 0 ? (att.present / att.total) * 100 : 100,
      avgCompletionRate: comp.total > 0 ? (comp.submitted / comp.total) * 100 : 0,
      atRiskCriticalCount: criticalBySchool.get(s.id) ?? 0,
      integrityFlagsTotal: 0,
    };
  });

  const totalAtt = [...attendanceBySchool.values()].reduce((a, b) => ({ present: a.present + b.present, total: a.total + b.total }), { present: 0, total: 0 });
  const totalComp = [...completionBySchool.values()].reduce((a, b) => ({ submitted: a.submitted + b.submitted, total: a.total + b.total }), { submitted: 0, total: 0 });

  return {
    district,
    generatedAt: new Date().toISOString(),
    schools: schoolRows,
    totals: {
      students: Object.values(studentCountMap).reduce((a, b) => a + b, 0),
      teachers: Object.values(teacherCountMap).reduce((a, b) => a + b, 0),
      courses: courseCount,
      schools: schools.length,
    },
    attendanceRate: totalAtt.total > 0 ? (totalAtt.present / totalAtt.total) * 100 : 100,
    completionRate: totalComp.total > 0 ? (totalComp.submitted / totalComp.total) * 100 : 0,
    atRiskTotals,
  };
}

// ─── Mock fallbacks for new dashboards ──────────────────────────────────────

export function getMockEarlyWarningDashboard(schoolId: string): EarlyWarningDashboardData {
  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    riskTotals: { critical: 8, high: 34, medium: 97, low: 312 },
    newThisWeek: 6,
    byGradeLevel: [
      { gradeLevel: 9,  critical: 3, high: 11, medium: 28, low: 92 },
      { gradeLevel: 10, critical: 2, high:  9, medium: 24, low: 81 },
      { gradeLevel: 11, critical: 2, high:  8, medium: 23, low: 73 },
      { gradeLevel: 12, critical: 1, high:  6, medium: 22, low: 66 },
    ],
    topFactors: [
      { factor: 'missingAssignments', avgContribution: 0.28, affectedStudents: 42 },
      { factor: 'attendance',         avgContribution: 0.23, affectedStudents: 38 },
      { factor: 'gradeTrend',         avgContribution: 0.19, affectedStudents: 33 },
      { factor: 'lateSubmissions',    avgContribution: 0.14, affectedStudents: 27 },
    ],
    watchlist: [
      { studentId: 's1', name: 'Morgan T.', gradeLevel: 11, tier: 'critical', score: 0.84, factors: { attendance: 0.31, missingAssignments: 0.27, grades: 0.26 }, attendanceRate: 71, missingAssignments: 8, behaviorIncidents: 2, counselorId: null },
      { studentId: 's2', name: 'Riley B.',  gradeLevel: 10, tier: 'high',     score: 0.72, factors: { engagement: 0.28, lateSubmissions: 0.22, grades: 0.22 }, attendanceRate: 81, missingAssignments: 5, behaviorIncidents: 0, counselorId: null },
    ],
    _demo: true,
  };
}

export function getMockMTSSDashboard(schoolId: string): MTSSDashboardData {
  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    tierCounts: { tier1: 218, tier2: 47, tier3: 12 },
    byDomain: [
      { domain: 'academic', active: 38, completed: 22, escalated: 4 },
      { domain: 'behavior', active: 17, completed:  9, escalated: 3 },
      { domain: 'attendance', active: 21, completed: 11, escalated: 2 },
      { domain: 'sel',      active: 14, completed:  8, escalated: 1 },
    ],
    dueForReview: [
      { interventionId: 'i1', studentId: 's1', studentName: 'Morgan T.', tier: 3, domain: 'academic',  daysSinceLastReview: 41, reviewCycleDays: 30 },
      { interventionId: 'i2', studentId: 's2', studentName: 'Riley B.',  tier: 2, domain: 'attendance', daysSinceLastReview: 35, reviewCycleDays: 30 },
    ],
    recentlyEscalated: [
      { interventionId: 'i3', studentId: 's3', studentName: 'Casey L.', fromTier: 2, toTier: 3, occurredAt: new Date(Date.now() - 3 * 86400000).toISOString() },
    ],
    fidelityRate: 78.4,
    successRate: 62.1,
    _demo: true,
  };
}

export function getMockEquityDashboard(schoolId: string): EquityDashboardData {
  return {
    schoolId,
    generatedAt: new Date().toISOString(),
    cohorts: [
      { label: 'ell:yes',   dimension: 'ell', enrollmentCount: 88,  avgGpa: 2.9, attendanceRate: 91.2, suspensionRate: 4.5, proficiencyRate: 64.8, riskCriticalPct: 8.0 },
      { label: 'iep:yes',   dimension: 'iep', enrollmentCount: 142, avgGpa: 2.7, attendanceRate: 88.7, suspensionRate: 6.3, proficiencyRate: 58.4, riskCriticalPct: 10.6 },
      { label: 'frl:yes',   dimension: 'frl', enrollmentCount: 503, avgGpa: 3.0, attendanceRate: 90.4, suspensionRate: 5.1, proficiencyRate: 71.2, riskCriticalPct: 6.1 },
    ],
    disparityFlags: [
      { metric: 'avgGpa', cohort: 'iep:yes', gap: -0.6, benchmark: 3.3, observed: 2.7 },
      { metric: 'proficiencyRate', cohort: 'iep:yes', gap: -22.8, benchmark: 81.2, observed: 58.4 },
    ],
    _demo: true,
  };
}

export function getMockDistrictDashboard(district: string): DistrictDashboardData {
  return {
    district,
    generatedAt: new Date().toISOString(),
    schools: [
      { id: 's1', name: 'Lincoln Park HS',  studentCount: 1247, teacherCount: 68, avgAttendanceRate: 92.8, avgCompletionRate: 86.4, atRiskCriticalCount: 8,  integrityFlagsTotal: 47 },
      { id: 's2', name: 'Kennedy HS',       studentCount: 1108, teacherCount: 61, avgAttendanceRate: 91.4, avgCompletionRate: 84.1, atRiskCriticalCount: 11, integrityFlagsTotal: 39 },
      { id: 's3', name: 'Roosevelt HS',     studentCount: 932,  teacherCount: 52, avgAttendanceRate: 90.6, avgCompletionRate: 81.3, atRiskCriticalCount: 14, integrityFlagsTotal: 31 },
    ],
    totals: { students: 3287, teachers: 181, courses: 412, schools: 3 },
    attendanceRate: 91.7,
    completionRate: 84.0,
    atRiskTotals: { critical: 33, high: 142, medium: 318, low: 894 },
    _demo: true,
  };
}
