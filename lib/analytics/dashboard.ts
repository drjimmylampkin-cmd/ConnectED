/**
 * Dashboard analytics queries — server-side only.
 * All queries enforce schoolId scoping for tenant isolation.
 */

export interface StudentDashboardData {
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  enrollments: Array<{ courseId: string; courseTitle: string; finalGrade: number | null; letterGrade: string | null; status: string }>;
  assignmentStats: { total: number; submitted: number; graded: number; late: number; completionRate: number };
  attendanceRate: number;
  riskScore: { score: number; tier: string; factors: Record<string, number> } | null;
  recentActivity: Array<{ type: string; description: string; occurredAt: string }>;
  integrityFlags: { aiDetectionCount: number; plagiarismCount: number };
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
}

export interface ParentDashboardData {
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  grades: Array<{ courseTitle: string; grade: number | null; letterGrade: string | null }>;
  attendance: { rate: number; absences: number; tardies: number };
  recentFeedback: Array<{ assignmentTitle: string; courseTitle: string; feedback: string; gradedAt: string }>;
  alerts: Array<{ type: string; message: string; severity: 'info' | 'warning' | 'critical'; createdAt: string }>;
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
  };
}
