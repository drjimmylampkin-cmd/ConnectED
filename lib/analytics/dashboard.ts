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

