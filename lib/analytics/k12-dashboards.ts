/**
 * K-12 Academic Dashboard data interfaces and mock generators.
 * Covers all 15 dashboard types specified in the K-12 analytics framework.
 */

// ─── 1. Student Profile Dashboard ────────────────────────────────────────────

export interface StudentProfileDashboard {
  student: {
    id: string; firstName: string; lastName: string;
    gradeLevel: number; gpa: number | null; graduationYear: number;
    iepStatus: boolean; ellStatus: boolean; section504: boolean;
  };
  courseGrades: Array<{ courseId: string; courseTitle: string; grade: number | null; letterGrade: string | null; credits: number }>;
  stateAssessments: Array<{ subject: string; score: number; level: string; date: string }>;
  attendanceRate: number;
  attendanceHistory: Array<{ month: string; rate: number }>;
  behaviorIncidents: Array<{ date: string; type: string; description: string; severity: string }>;
  readingGrowth: Array<{ period: string; score: number; percentile: number }>;
  mathGrowth: Array<{ period: string; score: number; percentile: number }>;
  interventionHistory: Array<{ name: string; tier: number; area: string; status: string; startDate: string; endDate: string | null; progress: number }>;
  accommodations: string[];
  riskIndicators: { overall: string; attendance: string; grades: string; behavior: string; engagement: string };
  goalTracking: Array<{ goal: string; target: number; current: number; unit: string }>;
  communicationLog: Array<{ date: string; from: string; subject: string; type: string }>;
  _demo?: boolean;
}

// ─── 2. Teacher Classroom Dashboard ──────────────────────────────────────────

export interface TeacherClassroomDashboard {
  course: { id: string; title: string; code: string; period: string; enrollmentCount: number };
  assignmentCompletion: { completed: number; missing: number; late: number; total: number };
  averageGrade: number;
  gradeDistribution: Record<string, number>;
  standardsMastery: Array<{ standardCode: string; title: string; mastered: number; developing: number; notStarted: number; total: number }>;
  attendanceSummary: { present: number; absent: number; tardy: number; total: number };
  missingWork: Array<{ studentName: string; assignmentTitle: string; dueDate: string; daysLate: number }>;
  atRiskStudents: Array<{ id: string; name: string; riskLevel: string; score: number; factors: string[] }>;
  assignmentTrends: Array<{ assignment: string; avgScore: number; completionRate: number }>;
  skillGapGroups: Array<{ skill: string; students: string[]; recommendedAction: string }>;
  _demo?: boolean;
}

// ─── 3. School Leader Dashboard ──────────────────────────────────────────────

export interface SchoolLeaderDashboard {
  school: { name: string; totalStudents: number; totalTeachers: number; totalCourses: number };
  proficiencyRates: { ela: number; math: number; science: number; overall: number };
  growthPercentiles: { ela: number; math: number; science: number };
  attendanceMetrics: { averageDailyAttendance: number; chronicAbsenteeism: number; tardyRate: number };
  suspensionRates: { inSchool: number; outOfSchool: number; total: number };
  graduationReadiness: { onTrack: number; atRisk: number; offTrack: number; totalSeniors: number };
  teacherEvaluation: { highlyEffective: number; effective: number; developing: number; ineffective: number };
  cohortComparisons: Array<{ cohort: string; proficiency: number; growth: number; attendance: number }>;
  trendLines: Array<{ period: string; proficiency: number; attendance: number; behavior: number }>;
  equityBreakdowns: Array<{ group: string; proficiency: number; growth: number; gap: number }>;
  _demo?: boolean;
}

// ─── 4. District Dashboard ───────────────────────────────────────────────────

export interface DistrictDashboard {
  district: { name: string; totalSchools: number; totalStudents: number; totalTeachers: number };
  schoolPerformance: Array<{
    schoolName: string; proficiency: number; growth: number; attendance: number;
    graduationRate: number; suspensionRate: number; ranking: number;
  }>;
  achievementBySchool: Array<{ school: string; ela: number; math: number; science: number }>;
  graduationRates: Array<{ school: string; rate: number; trend: number }>;
  budgetMetrics: { totalBudget: number; perPupil: number; instructionalPct: number; adminPct: number };
  staffingVacancies: { teacherVacancies: number; supportStaffVacancies: number; fillRate: number };
  equityIndicators: Array<{ metric: string; advantaged: number; disadvantaged: number; gap: number }>;
  subgroupFilters: Array<{ group: string; count: number; proficiency: number; attendance: number }>;
  _demo?: boolean;
}

// ─── 5. Standards Mastery Dashboard ──────────────────────────────────────────

export interface StandardsMasteryDashboard {
  subject: string;
  gradeLevel: number;
  standards: Array<{
    code: string; title: string; domain: string;
    mastered: number; developing: number; approaching: number; notStarted: number;
    totalStudents: number; avgScore: number;
    reteachRecommended: boolean;
  }>;
  heatMapData: Array<{ studentName: string; scores: Record<string, number> }>;
  overallMastery: { mastered: number; developing: number; approaching: number; notStarted: number };
  _demo?: boolean;
}

// ─── 6. Early Warning Dashboard ──────────────────────────────────────────────

export interface EarlyWarningDashboard {
  summary: { totalStudents: number; atRisk: number; critical: number; high: number; medium: number; low: number };
  indicators: {
    attendanceBelowThreshold: number;
    failingGrades: number;
    behaviorIncidents: number;
    mobilityFlag: number;
    creditDeficiency: number;
  };
  students: Array<{
    id: string; name: string; gradeLevel: number;
    compositeRiskScore: number; riskTier: string;
    factors: { attendance: number; grades: number; behavior: number; credits: number; engagement: number };
    recommendedInterventions: string[];
    trend: 'improving' | 'stable' | 'declining';
  }>;
  trendData: Array<{ period: string; atRiskCount: number; interventionCount: number }>;
  _demo?: boolean;
}

// ─── 7. MTSS/RTI Dashboard ──────────────────────────────────────────────────

export interface MTSSDashboard {
  tierSummary: { tier1: number; tier2: number; tier3: number; total: number };
  interventions: Array<{
    id: string; studentName: string; interventionName: string;
    tier: number; area: string; status: string;
    startDate: string; weeksActive: number;
    baselineScore: number; currentScore: number; targetScore: number;
    goalAttainment: number;
    progressData: Array<{ date: string; score: number }>;
  }>;
  areaBreakdown: Array<{ area: string; tier1: number; tier2: number; tier3: number }>;
  movementSummary: { movedUp: number; movedDown: number; exited: number; maintained: number };
  _demo?: boolean;
}

// ─── 8. Assessment Dashboard ─────────────────────────────────────────────────

export interface AssessmentDashboard {
  assessments: Array<{
    name: string; type: string; date: string;
    proficiency: { advanced: number; proficient: number; basic: number; belowBasic: number };
    growth: number;
    avgScore: number;
  }>;
  itemAnalysis: Array<{ question: string; correctPct: number; difficulty: string; standard: string }>;
  strandPerformance: Array<{ strand: string; score: number; benchmark: number }>;
  comparisons: Array<{ group: string; score: number; growth: number }>;
  _demo?: boolean;
}

// ─── 9. Attendance Dashboard ─────────────────────────────────────────────────

export interface AttendanceDashboard {
  summary: { averageDailyAttendance: number; chronicAbsenteeismRate: number; totalEnrolled: number };
  dailyTrend: Array<{ date: string; rate: number; enrolled: number; present: number }>;
  byGrade: Array<{ grade: number; rate: number; chronicAbsentees: number; total: number }>;
  topAbsentStudents: Array<{ id: string; name: string; gradeLevel: number; absences: number; rate: number; trend: string }>;
  tardyCounts: Array<{ period: string; count: number }>;
  byDayOfWeek: Array<{ day: string; rate: number }>;
  _demo?: boolean;
}

// ─── 10. Behavior Dashboard ──────────────────────────────────────────────────

export interface BehaviorDashboard {
  summary: { totalReferrals: number; totalSuspensions: number; positivePoints: number; trend: number };
  incidentsByType: Array<{ type: string; count: number; pct: number }>;
  incidentsByMonth: Array<{ month: string; referrals: number; suspensions: number; positiveEvents: number }>;
  incidentsByLocation: Array<{ location: string; count: number }>;
  topStudents: Array<{ id: string; name: string; incidents: number; suspensionDays: number; positivePoints: number }>;
  disproportionality: Array<{ group: string; incidentRate: number; populationPct: number; ratio: number }>;
  _demo?: boolean;
}

// ─── 11. Graduation Readiness Dashboard ──────────────────────────────────────

export interface GraduationReadinessDashboard {
  summary: { totalSeniors: number; onTrack: number; atRisk: number; offTrack: number; graduated: number };
  requirements: Array<{
    name: string; category: string;
    completed: number; inProgress: number; notStarted: number; total: number;
  }>;
  students: Array<{
    id: string; name: string; gradeLevel: number; gpa: number;
    creditsEarned: number; creditsRequired: number;
    onTrack: boolean; missingRequirements: string[];
  }>;
  gpaDistribution: Record<string, number>;
  fafsaCompletion: { completed: number; inProgress: number; notStarted: number; total: number };
  actSatScores: { avgComposite: number; meetingBenchmark: number; total: number };
  _demo?: boolean;
}

// ─── 12. Parent Dashboard ────────────────────────────────────────────────────

export interface ParentDashboardEnhanced {
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  grades: Array<{ courseTitle: string; grade: number | null; letterGrade: string | null; teacherName: string }>;
  attendance: { rate: number; absences: number; tardies: number; excused: number };
  assignments: Array<{ title: string; course: string; dueDate: string; status: string; grade: number | null }>;
  teacherMessages: Array<{ from: string; subject: string; date: string; preview: string }>;
  upcomingEvents: Array<{ title: string; date: string; type: string }>;
  alerts: Array<{ type: string; message: string; severity: 'info' | 'warning' | 'critical'; date: string }>;
  goalProgress: Array<{ goal: string; current: number; target: number }>;
  _demo?: boolean;
}

// ─── 13. Student Self-Tracking Dashboard ─────────────────────────────────────

export interface StudentSelfDashboard {
  student: { firstName: string; lastName: string; gradeLevel: number; gpa: number | null };
  gpaHistory: Array<{ term: string; gpa: number }>;
  attendanceStreak: { current: number; best: number; rate: number };
  missingAssignments: Array<{ title: string; course: string; dueDate: string; pointsPossible: number }>;
  goalProgress: Array<{ id: string; goal: string; category: string; target: number; current: number; unit: string; deadline: string }>;
  achievements: Array<{ name: string; description: string; earnedAt: string; icon: string }>;
  weeklySchedule: Array<{ day: string; courses: Array<{ time: string; title: string; room: string }> }>;
  _demo?: boolean;
}

// ─── 14. Equity Dashboard ────────────────────────────────────────────────────

export interface EquityDashboard {
  filters: Array<{ category: string; groups: Array<{ name: string; count: number }> }>;
  achievementGaps: Array<{ subject: string; groups: Array<{ name: string; proficiency: number }> }>;
  disciplineDisproportionality: Array<{ group: string; enrollmentPct: number; disciplinePct: number; ratio: number }>;
  advancedCoursework: Array<{ group: string; enrollmentPct: number; apEnrollmentPct: number; gap: number }>;
  attendanceByGroup: Array<{ group: string; rate: number; chronicAbsenteeism: number }>;
  giftedTalentedAccess: Array<{ group: string; populationPct: number; giftedPct: number }>;
  trendByGroup: Array<{ period: string; groups: Record<string, number> }>;
  _demo?: boolean;
}

// ─── 15. Postsecondary Readiness Dashboard ───────────────────────────────────

export interface PostsecondaryDashboard {
  summary: { totalSeniors: number; collegeReady: number; careerReady: number; dualReady: number };
  industryCertifications: Array<{ name: string; earned: number; inProgress: number; total: number }>;
  dualEnrollment: { enrolled: number; creditsEarned: number; avgGrade: number; total: number };
  fafsaCompletion: { completed: number; inProgress: number; notStarted: number; deadline: string };
  scholarshipApplications: { total: number; awarded: number; totalAmount: number };
  actSatScores: Array<{ subject: string; avgScore: number; benchmark: number; meetingBenchmark: number }>;
  collegeAcceptances: { applied: number; accepted: number; enrolled: number };
  careerPathways: Array<{ pathway: string; enrolled: number; certifications: number; internships: number }>;
  _demo?: boolean;
}

// ─── Mock data generators ────────────────────────────────────────────────────

export function getMockStudentProfileDashboard(studentId: string): StudentProfileDashboard {
  return {
    student: {
      id: studentId, firstName: 'Alex', lastName: 'Johnson', gradeLevel: 11,
      gpa: 3.4, graduationYear: 2027, iepStatus: false, ellStatus: false, section504: false,
    },
    courseGrades: [
      { courseId: 'c1', courseTitle: 'AP English Literature', grade: 88, letterGrade: 'B+', credits: 1 },
      { courseId: 'c2', courseTitle: 'Calculus BC', grade: 92, letterGrade: 'A-', credits: 1 },
      { courseId: 'c3', courseTitle: 'US History', grade: 79, letterGrade: 'C+', credits: 1 },
      { courseId: 'c4', courseTitle: 'Chemistry', grade: 85, letterGrade: 'B', credits: 1 },
      { courseId: 'c5', courseTitle: 'Spanish III', grade: 91, letterGrade: 'A-', credits: 1 },
      { courseId: 'c6', courseTitle: 'PE / Health', grade: 95, letterGrade: 'A', credits: 0.5 },
    ],
    stateAssessments: [
      { subject: 'ELA', score: 742, level: 'Meeting', date: '2025-04-15' },
      { subject: 'Math', score: 718, level: 'Approaching', date: '2025-04-16' },
      { subject: 'Science', score: 755, level: 'Meeting', date: '2025-04-17' },
    ],
    attendanceRate: 94.2,
    attendanceHistory: [
      { month: 'Sep', rate: 97.5 }, { month: 'Oct', rate: 95.0 }, { month: 'Nov', rate: 92.1 },
      { month: 'Dec', rate: 90.8 }, { month: 'Jan', rate: 94.2 },
    ],
    behaviorIncidents: [
      { date: '2025-11-03', type: 'tardy', description: 'Late to 3rd period', severity: 'minor' },
    ],
    readingGrowth: [
      { period: 'Fall BOY', score: 218, percentile: 62 },
      { period: 'Winter MOY', score: 225, percentile: 67 },
      { period: 'Spring EOY', score: 231, percentile: 71 },
    ],
    mathGrowth: [
      { period: 'Fall BOY', score: 232, percentile: 71 },
      { period: 'Winter MOY', score: 238, percentile: 74 },
      { period: 'Spring EOY', score: 244, percentile: 78 },
    ],
    interventionHistory: [
      { name: 'After-School Tutoring — Math', tier: 2, area: 'math', status: 'completed', startDate: '2025-09-15', endDate: '2025-12-20', progress: 100 },
    ],
    accommodations: [],
    riskIndicators: { overall: 'low', attendance: 'low', grades: 'low', behavior: 'low', engagement: 'medium' },
    goalTracking: [
      { goal: 'Raise GPA to 3.5', target: 3.5, current: 3.4, unit: 'GPA' },
      { goal: 'Complete 20 service hours', target: 20, current: 12, unit: 'hours' },
    ],
    communicationLog: [
      { date: '2025-01-10', from: 'Ms. Rodriguez', subject: 'Great progress in Calculus', type: 'positive' },
      { date: '2025-01-05', from: 'Mr. Thompson', subject: 'Missing assignment reminder', type: 'reminder' },
    ],
    _demo: true,
  };
}

export function getMockTeacherClassroomDashboard(): TeacherClassroomDashboard {
  return {
    course: { id: 'c1', title: 'AP English Literature', code: 'ENG-301', period: '3rd Period', enrollmentCount: 28 },
    assignmentCompletion: { completed: 622, missing: 42, late: 18, total: 682 },
    averageGrade: 83.2,
    gradeDistribution: { 'A (90-100)': 7, 'B (80-89)': 11, 'C (70-79)': 6, 'D (60-69)': 3, 'F (<60)': 1 },
    standardsMastery: [
      { standardCode: 'RL.11.1', title: 'Cite textual evidence', mastered: 18, developing: 7, notStarted: 3, total: 28 },
      { standardCode: 'RL.11.2', title: 'Determine themes', mastered: 14, developing: 10, notStarted: 4, total: 28 },
      { standardCode: 'RL.11.3', title: 'Analyze characters', mastered: 20, developing: 6, notStarted: 2, total: 28 },
      { standardCode: 'W.11.1', title: 'Write arguments', mastered: 12, developing: 12, notStarted: 4, total: 28 },
      { standardCode: 'W.11.2', title: 'Write informative texts', mastered: 15, developing: 9, notStarted: 4, total: 28 },
    ],
    attendanceSummary: { present: 24, absent: 2, tardy: 2, total: 28 },
    missingWork: [
      { studentName: 'Jordan Mitchell', assignmentTitle: 'Gatsby Analysis Essay', dueDate: '2025-01-08', daysLate: 5 },
      { studentName: 'Taylor Robinson', assignmentTitle: 'Poetry Response Journal', dueDate: '2025-01-10', daysLate: 3 },
      { studentName: 'Morgan Torres', assignmentTitle: 'Gatsby Analysis Essay', dueDate: '2025-01-08', daysLate: 5 },
      { studentName: 'Morgan Torres', assignmentTitle: 'Vocabulary Quiz Ch. 7', dueDate: '2025-01-12', daysLate: 1 },
    ],
    atRiskStudents: [
      { id: 's1', name: 'Morgan Torres', riskLevel: 'high', score: 0.72, factors: ['failing grade', 'missing work', 'attendance'] },
      { id: 's2', name: 'Casey Lewis', riskLevel: 'medium', score: 0.54, factors: ['declining grades', 'missing work'] },
      { id: 's3', name: 'Jordan Mitchell', riskLevel: 'medium', score: 0.48, factors: ['missing work', 'late submissions'] },
    ],
    assignmentTrends: [
      { assignment: 'Essay #1', avgScore: 78, completionRate: 89 },
      { assignment: 'Quiz Ch. 3-4', avgScore: 82, completionRate: 96 },
      { assignment: 'Essay #2', avgScore: 81, completionRate: 86 },
      { assignment: 'Midterm Exam', avgScore: 77, completionRate: 100 },
      { assignment: 'Essay #3', avgScore: 84, completionRate: 91 },
    ],
    skillGapGroups: [
      { skill: 'Argumentative Writing', students: ['Morgan T.', 'Casey L.', 'Jordan M.', 'Riley B.'], recommendedAction: 'Small group writing workshop — Tier 2' },
      { skill: 'Textual Evidence', students: ['Taylor R.', 'Alex P.', 'Sam W.'], recommendedAction: 'Guided close-reading practice' },
    ],
    _demo: true,
  };
}

export function getMockSchoolLeaderDashboard(): SchoolLeaderDashboard {
  return {
    school: { name: 'Abraham Lincoln High School', totalStudents: 1247, totalTeachers: 68, totalCourses: 142 },
    proficiencyRates: { ela: 62.4, math: 54.8, science: 58.1, overall: 58.4 },
    growthPercentiles: { ela: 56, math: 52, science: 48 },
    attendanceMetrics: { averageDailyAttendance: 92.8, chronicAbsenteeism: 14.2, tardyRate: 8.3 },
    suspensionRates: { inSchool: 3.2, outOfSchool: 1.8, total: 5.0 },
    graduationReadiness: { onTrack: 248, atRisk: 42, offTrack: 18, totalSeniors: 308 },
    teacherEvaluation: { highlyEffective: 18, effective: 34, developing: 12, ineffective: 4 },
    cohortComparisons: [
      { cohort: 'Class of 2027 (Gr 11)', proficiency: 58.4, growth: 52, attendance: 92.8 },
      { cohort: 'Class of 2028 (Gr 10)', proficiency: 55.1, growth: 49, attendance: 91.2 },
      { cohort: 'Class of 2029 (Gr 9)', proficiency: 51.8, growth: 46, attendance: 93.5 },
    ],
    trendLines: [
      { period: '2022-23', proficiency: 52.1, attendance: 89.4, behavior: 7.2 },
      { period: '2023-24', proficiency: 55.3, attendance: 91.0, behavior: 6.1 },
      { period: '2024-25', proficiency: 57.8, attendance: 92.1, behavior: 5.4 },
      { period: '2025-26', proficiency: 58.4, attendance: 92.8, behavior: 5.0 },
    ],
    equityBreakdowns: [
      { group: 'Black/African American', proficiency: 48.2, growth: 47, gap: -10.2 },
      { group: 'Hispanic/Latino', proficiency: 52.1, growth: 50, gap: -6.3 },
      { group: 'White', proficiency: 68.4, growth: 58, gap: 10.0 },
      { group: 'Asian', proficiency: 72.1, growth: 62, gap: 13.7 },
      { group: 'Econ. Disadvantaged', proficiency: 46.8, growth: 45, gap: -11.6 },
      { group: 'Students w/ Disabilities', proficiency: 32.4, growth: 41, gap: -26.0 },
      { group: 'English Learners', proficiency: 38.1, growth: 52, gap: -20.3 },
    ],
    _demo: true,
  };
}

export function getMockDistrictDashboard(): DistrictDashboard {
  return {
    district: { name: 'Chicago Public Schools', totalSchools: 634, totalStudents: 322_000, totalTeachers: 21_500 },
    schoolPerformance: [
      { schoolName: 'Lincoln Park HS', proficiency: 58.4, growth: 52, attendance: 92.8, graduationRate: 88.2, suspensionRate: 5.0, ranking: 1 },
      { schoolName: 'Whitney Young Magnet', proficiency: 78.2, growth: 65, attendance: 96.1, graduationRate: 97.4, suspensionRate: 1.2, ranking: 2 },
      { schoolName: 'Jones College Prep', proficiency: 74.8, growth: 61, attendance: 95.3, graduationRate: 96.1, suspensionRate: 1.8, ranking: 3 },
      { schoolName: 'Westinghouse CP', proficiency: 42.1, growth: 44, attendance: 86.4, graduationRate: 72.8, suspensionRate: 8.4, ranking: 4 },
      { schoolName: 'Simeon Career Academy', proficiency: 38.6, growth: 42, attendance: 84.2, graduationRate: 68.4, suspensionRate: 9.1, ranking: 5 },
    ],
    achievementBySchool: [
      { school: 'Lincoln Park HS', ela: 62.4, math: 54.8, science: 58.1 },
      { school: 'Whitney Young', ela: 82.1, math: 76.3, science: 74.8 },
      { school: 'Jones Prep', ela: 78.4, math: 72.1, science: 71.2 },
      { school: 'Westinghouse', ela: 44.2, math: 38.4, science: 42.1 },
      { school: 'Simeon', ela: 40.1, math: 34.8, science: 38.6 },
    ],
    graduationRates: [
      { school: 'Lincoln Park HS', rate: 88.2, trend: 2.1 },
      { school: 'Whitney Young', rate: 97.4, trend: 0.4 },
      { school: 'Jones Prep', rate: 96.1, trend: 1.2 },
      { school: 'Westinghouse', rate: 72.8, trend: -1.4 },
      { school: 'Simeon', rate: 68.4, trend: -2.8 },
    ],
    budgetMetrics: { totalBudget: 9_400_000_000, perPupil: 29_192, instructionalPct: 52, adminPct: 12 },
    staffingVacancies: { teacherVacancies: 842, supportStaffVacancies: 316, fillRate: 91.2 },
    equityIndicators: [
      { metric: 'Reading Proficiency', advantaged: 68.4, disadvantaged: 42.1, gap: 26.3 },
      { metric: 'Math Proficiency', advantaged: 62.1, disadvantaged: 34.8, gap: 27.3 },
      { metric: 'Graduation Rate', advantaged: 94.2, disadvantaged: 72.4, gap: 21.8 },
      { metric: 'Chronic Absenteeism', advantaged: 8.4, disadvantaged: 22.1, gap: 13.7 },
    ],
    subgroupFilters: [
      { group: 'All Students', count: 322000, proficiency: 56.2, attendance: 91.4 },
      { group: 'Black/African American', count: 115920, proficiency: 44.8, attendance: 88.2 },
      { group: 'Hispanic/Latino', count: 148120, proficiency: 48.4, attendance: 90.1 },
      { group: 'White', count: 32200, proficiency: 72.1, attendance: 95.4 },
      { group: 'Low Income', count: 241500, proficiency: 42.1, attendance: 88.6 },
    ],
    _demo: true,
  };
}

export function getMockStandardsMasteryDashboard(): StandardsMasteryDashboard {
  return {
    subject: 'Mathematics',
    gradeLevel: 11,
    standards: [
      { code: 'A-SSE.1', title: 'Interpret expressions', domain: 'Seeing Structure in Expressions', mastered: 18, developing: 6, approaching: 3, notStarted: 1, totalStudents: 28, avgScore: 82.4, reteachRecommended: false },
      { code: 'A-SSE.2', title: 'Use structure to rewrite', domain: 'Seeing Structure in Expressions', mastered: 12, developing: 8, approaching: 5, notStarted: 3, totalStudents: 28, avgScore: 71.2, reteachRecommended: true },
      { code: 'A-APR.1', title: 'Polynomial arithmetic', domain: 'Arithmetic with Polynomials', mastered: 20, developing: 5, approaching: 2, notStarted: 1, totalStudents: 28, avgScore: 86.1, reteachRecommended: false },
      { code: 'A-CED.1', title: 'Create equations', domain: 'Creating Equations', mastered: 10, developing: 10, approaching: 5, notStarted: 3, totalStudents: 28, avgScore: 68.4, reteachRecommended: true },
      { code: 'F-IF.1', title: 'Understand functions', domain: 'Interpreting Functions', mastered: 22, developing: 4, approaching: 1, notStarted: 1, totalStudents: 28, avgScore: 88.7, reteachRecommended: false },
      { code: 'F-IF.4', title: 'Interpret key features', domain: 'Interpreting Functions', mastered: 15, developing: 8, approaching: 3, notStarted: 2, totalStudents: 28, avgScore: 76.3, reteachRecommended: false },
      { code: 'F-BF.1', title: 'Build functions', domain: 'Building Functions', mastered: 8, developing: 10, approaching: 6, notStarted: 4, totalStudents: 28, avgScore: 62.8, reteachRecommended: true },
      { code: 'S-ID.1', title: 'Represent data', domain: 'Interpreting Data', mastered: 24, developing: 3, approaching: 1, notStarted: 0, totalStudents: 28, avgScore: 91.2, reteachRecommended: false },
    ],
    heatMapData: [
      { studentName: 'Alex J.', scores: { 'A-SSE.1': 92, 'A-SSE.2': 78, 'A-APR.1': 88, 'A-CED.1': 65, 'F-IF.1': 94, 'F-IF.4': 82, 'F-BF.1': 58, 'S-ID.1': 96 } },
      { studentName: 'Morgan T.', scores: { 'A-SSE.1': 68, 'A-SSE.2': 52, 'A-APR.1': 72, 'A-CED.1': 48, 'F-IF.1': 74, 'F-IF.4': 58, 'F-BF.1': 42, 'S-ID.1': 78 } },
      { studentName: 'Casey L.', scores: { 'A-SSE.1': 85, 'A-SSE.2': 71, 'A-APR.1': 90, 'A-CED.1': 72, 'F-IF.1': 88, 'F-IF.4': 78, 'F-BF.1': 65, 'S-ID.1': 92 } },
      { studentName: 'Riley B.', scores: { 'A-SSE.1': 94, 'A-SSE.2': 88, 'A-APR.1': 95, 'A-CED.1': 82, 'F-IF.1': 96, 'F-IF.4': 90, 'F-BF.1': 78, 'S-ID.1': 98 } },
      { studentName: 'Jordan M.', scores: { 'A-SSE.1': 72, 'A-SSE.2': 58, 'A-APR.1': 78, 'A-CED.1': 55, 'F-IF.1': 80, 'F-IF.4': 62, 'F-BF.1': 48, 'S-ID.1': 82 } },
    ],
    overallMastery: { mastered: 129, developing: 54, approaching: 26, notStarted: 15 },
    _demo: true,
  };
}

export function getMockEarlyWarningDashboard(): EarlyWarningDashboard {
  return {
    summary: { totalStudents: 1247, atRisk: 142, critical: 18, high: 42, medium: 82, low: 1105 },
    indicators: {
      attendanceBelowThreshold: 86,
      failingGrades: 64,
      behaviorIncidents: 38,
      mobilityFlag: 12,
      creditDeficiency: 28,
    },
    students: [
      { id: 's1', name: 'Darnell Williams', gradeLevel: 10, compositeRiskScore: 0.92, riskTier: 'critical',
        factors: { attendance: 0.95, grades: 0.88, behavior: 0.72, credits: 0.65, engagement: 0.80 },
        recommendedInterventions: ['Mentoring program', 'Credit recovery', 'Attendance contract'], trend: 'declining' },
      { id: 's2', name: 'Maria Gonzalez', gradeLevel: 11, compositeRiskScore: 0.84, riskTier: 'critical',
        factors: { attendance: 0.82, grades: 0.91, behavior: 0.30, credits: 0.78, engagement: 0.75 },
        recommendedInterventions: ['Academic tutoring', 'Credit recovery', 'Family engagement'], trend: 'stable' },
      { id: 's3', name: 'Jaylen Carter', gradeLevel: 9, compositeRiskScore: 0.76, riskTier: 'high',
        factors: { attendance: 0.88, grades: 0.72, behavior: 0.68, credits: 0.40, engagement: 0.62 },
        recommendedInterventions: ['Behavior intervention', 'Check-in/check-out'], trend: 'declining' },
      { id: 's4', name: 'Aisha Patel', gradeLevel: 10, compositeRiskScore: 0.68, riskTier: 'high',
        factors: { attendance: 0.75, grades: 0.62, behavior: 0.20, credits: 0.55, engagement: 0.58 },
        recommendedInterventions: ['Attendance support', 'Peer tutoring'], trend: 'improving' },
      { id: 's5', name: 'Kevin O\'Brien', gradeLevel: 12, compositeRiskScore: 0.62, riskTier: 'high',
        factors: { attendance: 0.42, grades: 0.58, behavior: 0.35, credits: 0.82, engagement: 0.52 },
        recommendedInterventions: ['Credit recovery', 'Senior mentoring'], trend: 'stable' },
      { id: 's6', name: 'Destiny Johnson', gradeLevel: 11, compositeRiskScore: 0.54, riskTier: 'medium',
        factors: { attendance: 0.55, grades: 0.48, behavior: 0.22, credits: 0.38, engagement: 0.45 },
        recommendedInterventions: ['Small group instruction'], trend: 'improving' },
    ],
    trendData: [
      { period: 'Sep', atRiskCount: 128, interventionCount: 84 },
      { period: 'Oct', atRiskCount: 134, interventionCount: 92 },
      { period: 'Nov', atRiskCount: 141, interventionCount: 108 },
      { period: 'Dec', atRiskCount: 138, interventionCount: 118 },
      { period: 'Jan', atRiskCount: 142, interventionCount: 124 },
    ],
    _demo: true,
  };
}

export function getMockMTSSDashboard(): MTSSDashboard {
  return {
    tierSummary: { tier1: 1048, tier2: 142, tier3: 57, total: 1247 },
    interventions: [
      { id: 'i1', studentName: 'Darnell Williams', interventionName: 'Wilson Reading System', tier: 3, area: 'reading', status: 'active', startDate: '2025-09-15', weeksActive: 18,
        baselineScore: 42, currentScore: 58, targetScore: 70, goalAttainment: 57,
        progressData: [{ date: '2025-09', score: 42 }, { date: '2025-10', score: 46 }, { date: '2025-11', score: 51 }, { date: '2025-12', score: 55 }, { date: '2026-01', score: 58 }] },
      { id: 'i2', studentName: 'Maria Gonzalez', interventionName: 'Math Intervention — Fractions', tier: 2, area: 'math', status: 'active', startDate: '2025-10-01', weeksActive: 14,
        baselineScore: 55, currentScore: 68, targetScore: 75, goalAttainment: 65,
        progressData: [{ date: '2025-10', score: 55 }, { date: '2025-11', score: 60 }, { date: '2025-12', score: 64 }, { date: '2026-01', score: 68 }] },
      { id: 'i3', studentName: 'Jaylen Carter', interventionName: 'Check-In/Check-Out (CICO)', tier: 2, area: 'behavior', status: 'active', startDate: '2025-11-01', weeksActive: 10,
        baselineScore: 38, currentScore: 62, targetScore: 80, goalAttainment: 57,
        progressData: [{ date: '2025-11', score: 38 }, { date: '2025-12', score: 48 }, { date: '2026-01', score: 62 }] },
      { id: 'i4', studentName: 'Aisha Patel', interventionName: 'Attendance Mentoring', tier: 2, area: 'attendance', status: 'active', startDate: '2025-09-01', weeksActive: 20,
        baselineScore: 72, currentScore: 88, targetScore: 92, goalAttainment: 80,
        progressData: [{ date: '2025-09', score: 72 }, { date: '2025-10', score: 78 }, { date: '2025-11', score: 82 }, { date: '2025-12', score: 86 }, { date: '2026-01', score: 88 }] },
      { id: 'i5', studentName: 'Kevin O\'Brien', interventionName: 'Credit Recovery — English', tier: 3, area: 'reading', status: 'active', startDate: '2025-10-15', weeksActive: 12,
        baselineScore: 48, currentScore: 61, targetScore: 70, goalAttainment: 59,
        progressData: [{ date: '2025-10', score: 48 }, { date: '2025-11', score: 54 }, { date: '2025-12', score: 58 }, { date: '2026-01', score: 61 }] },
    ],
    areaBreakdown: [
      { area: 'Reading', tier1: 0, tier2: 62, tier3: 28 },
      { area: 'Math', tier1: 0, tier2: 48, tier3: 18 },
      { area: 'Behavior', tier1: 0, tier2: 22, tier3: 8 },
      { area: 'Attendance', tier1: 0, tier2: 10, tier3: 3 },
    ],
    movementSummary: { movedUp: 8, movedDown: 14, exited: 22, maintained: 155 },
    _demo: true,
  };
}

export function getMockAssessmentDashboard(): AssessmentDashboard {
  return {
    assessments: [
      { name: 'IAR ELA — Spring 2025', type: 'state', date: '2025-04-15', proficiency: { advanced: 12, proficient: 28, basic: 32, belowBasic: 28 }, growth: 52, avgScore: 742 },
      { name: 'IAR Math — Spring 2025', type: 'state', date: '2025-04-16', proficiency: { advanced: 8, proficient: 22, basic: 38, belowBasic: 32 }, growth: 48, avgScore: 718 },
      { name: 'MAP Reading — Winter 2026', type: 'benchmark', date: '2026-01-10', proficiency: { advanced: 15, proficient: 30, basic: 35, belowBasic: 20 }, growth: 56, avgScore: 225 },
      { name: 'MAP Math — Winter 2026', type: 'benchmark', date: '2026-01-11', proficiency: { advanced: 10, proficient: 25, basic: 40, belowBasic: 25 }, growth: 50, avgScore: 238 },
    ],
    itemAnalysis: [
      { question: 'Q1 — Literary Analysis', correctPct: 72, difficulty: 'medium', standard: 'RL.11.1' },
      { question: 'Q2 — Inference', correctPct: 58, difficulty: 'hard', standard: 'RL.11.2' },
      { question: 'Q3 — Vocabulary in Context', correctPct: 84, difficulty: 'easy', standard: 'L.11.4' },
      { question: 'Q4 — Author\'s Purpose', correctPct: 65, difficulty: 'medium', standard: 'RI.11.6' },
      { question: 'Q5 — Text Structure', correctPct: 71, difficulty: 'medium', standard: 'RI.11.5' },
    ],
    strandPerformance: [
      { strand: 'Reading Literature', score: 68, benchmark: 65 },
      { strand: 'Reading Informational', score: 62, benchmark: 65 },
      { strand: 'Writing', score: 58, benchmark: 60 },
      { strand: 'Language', score: 72, benchmark: 65 },
      { strand: 'Number & Operations', score: 55, benchmark: 60 },
      { strand: 'Algebra', score: 52, benchmark: 60 },
      { strand: 'Geometry', score: 61, benchmark: 60 },
      { strand: 'Data & Statistics', score: 68, benchmark: 60 },
    ],
    comparisons: [
      { group: 'School Average', score: 58.4, growth: 52 },
      { group: 'District Average', score: 56.2, growth: 50 },
      { group: 'State Average', score: 54.8, growth: 51 },
    ],
    _demo: true,
  };
}

export function getMockAttendanceDashboard(): AttendanceDashboard {
  return {
    summary: { averageDailyAttendance: 92.8, chronicAbsenteeismRate: 14.2, totalEnrolled: 1247 },
    dailyTrend: [
      { date: '2026-01-06', rate: 93.1, enrolled: 1247, present: 1161 },
      { date: '2026-01-07', rate: 92.4, enrolled: 1247, present: 1153 },
      { date: '2026-01-08', rate: 91.8, enrolled: 1247, present: 1145 },
      { date: '2026-01-09', rate: 93.5, enrolled: 1247, present: 1166 },
      { date: '2026-01-10', rate: 90.2, enrolled: 1247, present: 1125 },
      { date: '2026-01-13', rate: 94.1, enrolled: 1247, present: 1174 },
      { date: '2026-01-14', rate: 93.8, enrolled: 1247, present: 1170 },
    ],
    byGrade: [
      { grade: 9, rate: 93.5, chronicAbsentees: 38, total: 342 },
      { grade: 10, rate: 92.1, chronicAbsentees: 48, total: 328 },
      { grade: 11, rate: 92.8, chronicAbsentees: 42, total: 298 },
      { grade: 12, rate: 92.4, chronicAbsentees: 49, total: 279 },
    ],
    topAbsentStudents: [
      { id: 's1', name: 'Darnell Williams', gradeLevel: 10, absences: 28, rate: 72.4, trend: 'declining' },
      { id: 's2', name: 'Keisha Brown', gradeLevel: 9, absences: 24, rate: 76.2, trend: 'stable' },
      { id: 's3', name: 'Marco Rodriguez', gradeLevel: 12, absences: 22, rate: 78.1, trend: 'improving' },
      { id: 's4', name: 'Destiny Johnson', gradeLevel: 11, absences: 19, rate: 81.2, trend: 'declining' },
      { id: 's5', name: 'Tyler Washington', gradeLevel: 10, absences: 18, rate: 82.4, trend: 'stable' },
    ],
    tardyCounts: [
      { period: 'Sep', count: 142 }, { period: 'Oct', count: 158 }, { period: 'Nov', count: 134 },
      { period: 'Dec', count: 128 }, { period: 'Jan', count: 148 },
    ],
    byDayOfWeek: [
      { day: 'Monday', rate: 91.2 }, { day: 'Tuesday', rate: 93.8 }, { day: 'Wednesday', rate: 94.1 },
      { day: 'Thursday', rate: 93.4 }, { day: 'Friday', rate: 89.6 },
    ],
    _demo: true,
  };
}

export function getMockBehaviorDashboard(): BehaviorDashboard {
  return {
    summary: { totalReferrals: 284, totalSuspensions: 42, positivePoints: 8420, trend: -8.2 },
    incidentsByType: [
      { type: 'Disruption', count: 82, pct: 28.9 },
      { type: 'Defiance', count: 54, pct: 19.0 },
      { type: 'Fighting', count: 28, pct: 9.9 },
      { type: 'Bullying', count: 22, pct: 7.7 },
      { type: 'Tardiness', count: 48, pct: 16.9 },
      { type: 'Technology Misuse', count: 32, pct: 11.3 },
      { type: 'Other', count: 18, pct: 6.3 },
    ],
    incidentsByMonth: [
      { month: 'Sep', referrals: 52, suspensions: 8, positiveEvents: 1420 },
      { month: 'Oct', referrals: 64, suspensions: 10, positiveEvents: 1680 },
      { month: 'Nov', referrals: 58, suspensions: 8, positiveEvents: 1820 },
      { month: 'Dec', referrals: 48, suspensions: 6, positiveEvents: 1540 },
      { month: 'Jan', referrals: 62, suspensions: 10, positiveEvents: 1960 },
    ],
    incidentsByLocation: [
      { location: 'Classroom', count: 124 },
      { location: 'Hallway', count: 68 },
      { location: 'Cafeteria', count: 42 },
      { location: 'Bus', count: 22 },
      { location: 'Gym', count: 18 },
      { location: 'Outside', count: 10 },
    ],
    topStudents: [
      { id: 's1', name: 'Jaylen Carter', incidents: 12, suspensionDays: 5, positivePoints: 82 },
      { id: 's2', name: 'Darnell Williams', incidents: 8, suspensionDays: 3, positivePoints: 124 },
      { id: 's3', name: 'Marcus Thompson', incidents: 7, suspensionDays: 2, positivePoints: 68 },
      { id: 's4', name: 'Tyler Washington', incidents: 6, suspensionDays: 0, positivePoints: 142 },
      { id: 's5', name: 'Aaliyah Davis', incidents: 5, suspensionDays: 1, positivePoints: 198 },
    ],
    disproportionality: [
      { group: 'Black/African American', incidentRate: 18.2, populationPct: 36.0, ratio: 1.42 },
      { group: 'Hispanic/Latino', incidentRate: 8.4, populationPct: 46.0, ratio: 0.82 },
      { group: 'White', incidentRate: 4.2, populationPct: 10.0, ratio: 0.92 },
      { group: 'Asian', incidentRate: 1.8, populationPct: 5.0, ratio: 0.64 },
      { group: 'Students w/ Disabilities', incidentRate: 22.4, populationPct: 14.0, ratio: 2.18 },
    ],
    _demo: true,
  };
}

export function getMockGraduationReadinessDashboard(): GraduationReadinessDashboard {
  return {
    summary: { totalSeniors: 308, onTrack: 248, atRisk: 42, offTrack: 18, graduated: 0 },
    requirements: [
      { name: 'English Credits', category: 'credits', completed: 272, inProgress: 28, notStarted: 8, total: 308 },
      { name: 'Math Credits', category: 'credits', completed: 258, inProgress: 38, notStarted: 12, total: 308 },
      { name: 'Science Credits', category: 'credits', completed: 264, inProgress: 32, notStarted: 12, total: 308 },
      { name: 'Social Studies Credits', category: 'credits', completed: 278, inProgress: 22, notStarted: 8, total: 308 },
      { name: 'PE/Health Credits', category: 'credits', completed: 292, inProgress: 12, notStarted: 4, total: 308 },
      { name: 'SAT/ACT Benchmark', category: 'assessment', completed: 188, inProgress: 82, notStarted: 38, total: 308 },
      { name: 'Service Learning Hours', category: 'service', completed: 204, inProgress: 68, notStarted: 36, total: 308 },
    ],
    students: [
      { id: 's1', name: 'Kevin O\'Brien', gradeLevel: 12, gpa: 1.8, creditsEarned: 18.5, creditsRequired: 24, onTrack: false, missingRequirements: ['Math Credits', 'Science Credits', 'Service Hours'] },
      { id: 's2', name: 'Aaliyah Davis', gradeLevel: 12, gpa: 2.4, creditsEarned: 20.5, creditsRequired: 24, onTrack: false, missingRequirements: ['Math Credits', 'SAT Benchmark'] },
      { id: 's3', name: 'Derek Chang', gradeLevel: 12, gpa: 3.8, creditsEarned: 23.5, creditsRequired: 24, onTrack: true, missingRequirements: [] },
      { id: 's4', name: 'Sophia Martinez', gradeLevel: 12, gpa: 3.2, creditsEarned: 22.0, creditsRequired: 24, onTrack: true, missingRequirements: ['Service Hours'] },
    ],
    gpaDistribution: { '4.0+': 28, '3.5-3.99': 52, '3.0-3.49': 68, '2.5-2.99': 72, '2.0-2.49': 48, '<2.0': 40 },
    fafsaCompletion: { completed: 184, inProgress: 62, notStarted: 62, total: 308 },
    actSatScores: { avgComposite: 21.4, meetingBenchmark: 188, total: 308 },
    _demo: true,
  };
}

export function getMockParentDashboardEnhanced(studentId: string): ParentDashboardEnhanced {
  return {
    student: { id: studentId, firstName: 'Sam', lastName: 'Johnson', gradeLevel: 10, gpa: 3.1 },
    grades: [
      { courseTitle: 'Algebra II', grade: 84, letterGrade: 'B', teacherName: 'Mr. Davis' },
      { courseTitle: 'English II', grade: 91, letterGrade: 'A-', teacherName: 'Ms. Rodriguez' },
      { courseTitle: 'Biology', grade: 76, letterGrade: 'C+', teacherName: 'Dr. Chen' },
      { courseTitle: 'World History', grade: 88, letterGrade: 'B+', teacherName: 'Mr. Thompson' },
      { courseTitle: 'Spanish II', grade: 92, letterGrade: 'A-', teacherName: 'Sra. Garcia' },
    ],
    attendance: { rate: 93.5, absences: 4, tardies: 2, excused: 3 },
    assignments: [
      { title: 'Quadratic Functions Worksheet', course: 'Algebra II', dueDate: '2026-01-15', status: 'submitted', grade: 88 },
      { title: 'Cell Division Lab Report', course: 'Biology', dueDate: '2026-01-14', status: 'graded', grade: 72 },
      { title: 'Persuasive Essay Final Draft', course: 'English II', dueDate: '2026-01-13', status: 'graded', grade: 94 },
      { title: 'Chapter 12 Review Questions', course: 'World History', dueDate: '2026-01-16', status: 'missing', grade: null },
    ],
    teacherMessages: [
      { from: 'Ms. Rodriguez', subject: 'Excellent essay work!', date: '2026-01-14', preview: 'Sam\'s persuasive essay showed strong improvement in thesis development...' },
      { from: 'Dr. Chen', subject: 'Lab report feedback', date: '2026-01-13', preview: 'The lab report needs more detail in the hypothesis section...' },
    ],
    upcomingEvents: [
      { title: 'Parent-Teacher Conference', date: '2026-01-22', type: 'conference' },
      { title: 'Science Fair', date: '2026-02-05', type: 'event' },
      { title: 'Mid-Term Exams', date: '2026-01-27', type: 'assessment' },
    ],
    alerts: [
      { type: 'attendance', message: '2 unexcused absences this month in Biology', severity: 'warning', date: '2026-01-12' },
      { type: 'missing_work', message: 'Missing assignment in World History (Chapter 12 Review)', severity: 'warning', date: '2026-01-16' },
    ],
    goalProgress: [
      { goal: 'Raise Biology grade to B', current: 76, target: 80 },
      { goal: 'Perfect attendance streak', current: 8, target: 20 },
    ],
    _demo: true,
  };
}

export function getMockStudentSelfDashboard(): StudentSelfDashboard {
  return {
    student: { firstName: 'Sam', lastName: 'Johnson', gradeLevel: 10, gpa: 3.1 },
    gpaHistory: [
      { term: 'Fr. Fall', gpa: 2.8 }, { term: 'Fr. Spring', gpa: 2.9 },
      { term: 'So. Fall', gpa: 3.0 }, { term: 'So. Spring (current)', gpa: 3.1 },
    ],
    attendanceStreak: { current: 8, best: 24, rate: 93.5 },
    missingAssignments: [
      { title: 'Chapter 12 Review Questions', course: 'World History', dueDate: '2026-01-16', pointsPossible: 25 },
    ],
    goalProgress: [
      { id: 'g1', goal: 'Raise GPA to 3.3', category: 'academic', target: 3.3, current: 3.1, unit: 'GPA', deadline: '2026-06-01' },
      { id: 'g2', goal: 'Complete 15 service hours', category: 'graduation', target: 15, current: 8, unit: 'hours', deadline: '2026-05-15' },
      { id: 'g3', goal: 'Read 12 books this year', category: 'personal', target: 12, current: 5, unit: 'books', deadline: '2026-06-01' },
      { id: 'g4', goal: '95% attendance rate', category: 'attendance', target: 95, current: 93.5, unit: '%', deadline: '2026-06-01' },
    ],
    achievements: [
      { name: 'Honor Roll', description: 'Achieved GPA of 3.0+ for Fall semester', earnedAt: '2026-01-05', icon: 'star' },
      { name: 'Perfect Week', description: '100% attendance for 5 consecutive days', earnedAt: '2025-12-20', icon: 'calendar' },
      { name: 'Essay Excellence', description: 'Scored 90+ on 3 consecutive essays', earnedAt: '2025-11-15', icon: 'award' },
    ],
    weeklySchedule: [
      { day: 'Monday', courses: [{ time: '8:00 AM', title: 'Algebra II', room: 'B204' }, { time: '9:15 AM', title: 'English II', room: 'A112' }, { time: '10:30 AM', title: 'Biology', room: 'C301' }, { time: '12:15 PM', title: 'World History', room: 'A208' }, { time: '1:30 PM', title: 'Spanish II', room: 'D105' }] },
      { day: 'Tuesday', courses: [{ time: '8:00 AM', title: 'Algebra II', room: 'B204' }, { time: '9:15 AM', title: 'PE / Health', room: 'Gym' }, { time: '10:30 AM', title: 'Biology', room: 'C301' }, { time: '12:15 PM', title: 'Art Elective', room: 'E102' }, { time: '1:30 PM', title: 'Spanish II', room: 'D105' }] },
    ],
    _demo: true,
  };
}

export function getMockEquityDashboard(): EquityDashboard {
  return {
    filters: [
      { category: 'Race/Ethnicity', groups: [{ name: 'Black/African American', count: 449 }, { name: 'Hispanic/Latino', count: 574 }, { name: 'White', count: 125 }, { name: 'Asian', count: 62 }, { name: 'Multi-racial', count: 37 }] },
      { category: 'Gender', groups: [{ name: 'Female', count: 636 }, { name: 'Male', count: 611 }] },
      { category: 'Program', groups: [{ name: 'Students w/ Disabilities', count: 175 }, { name: 'English Learners', count: 198 }, { name: 'Economically Disadvantaged', count: 873 }] },
    ],
    achievementGaps: [
      { subject: 'ELA', groups: [{ name: 'Black', proficiency: 42.8 }, { name: 'Hispanic', proficiency: 48.4 }, { name: 'White', proficiency: 72.1 }, { name: 'Asian', proficiency: 78.4 }, { name: 'Econ. Disadvantaged', proficiency: 40.2 }] },
      { subject: 'Math', groups: [{ name: 'Black', proficiency: 34.2 }, { name: 'Hispanic', proficiency: 42.1 }, { name: 'White', proficiency: 68.4 }, { name: 'Asian', proficiency: 82.1 }, { name: 'Econ. Disadvantaged', proficiency: 32.8 }] },
      { subject: 'Science', groups: [{ name: 'Black', proficiency: 38.4 }, { name: 'Hispanic', proficiency: 44.8 }, { name: 'White', proficiency: 66.2 }, { name: 'Asian', proficiency: 74.8 }, { name: 'Econ. Disadvantaged', proficiency: 36.1 }] },
    ],
    disciplineDisproportionality: [
      { group: 'Black/African American', enrollmentPct: 36.0, disciplinePct: 52.1, ratio: 1.45 },
      { group: 'Hispanic/Latino', enrollmentPct: 46.0, disciplinePct: 32.4, ratio: 0.70 },
      { group: 'White', enrollmentPct: 10.0, disciplinePct: 8.2, ratio: 0.82 },
      { group: 'Students w/ Disabilities', enrollmentPct: 14.0, disciplinePct: 28.4, ratio: 2.03 },
    ],
    advancedCoursework: [
      { group: 'Black/African American', enrollmentPct: 36.0, apEnrollmentPct: 18.4, gap: -17.6 },
      { group: 'Hispanic/Latino', enrollmentPct: 46.0, apEnrollmentPct: 28.2, gap: -17.8 },
      { group: 'White', enrollmentPct: 10.0, apEnrollmentPct: 24.1, gap: 14.1 },
      { group: 'Asian', enrollmentPct: 5.0, apEnrollmentPct: 22.8, gap: 17.8 },
      { group: 'Econ. Disadvantaged', enrollmentPct: 70.0, apEnrollmentPct: 42.1, gap: -27.9 },
    ],
    attendanceByGroup: [
      { group: 'Black/African American', rate: 88.2, chronicAbsenteeism: 22.4 },
      { group: 'Hispanic/Latino', rate: 91.4, chronicAbsenteeism: 14.8 },
      { group: 'White', rate: 95.2, chronicAbsenteeism: 6.2 },
      { group: 'Asian', rate: 96.8, chronicAbsenteeism: 4.1 },
      { group: 'Econ. Disadvantaged', rate: 88.6, chronicAbsenteeism: 21.8 },
      { group: 'English Learners', rate: 90.2, chronicAbsenteeism: 16.4 },
    ],
    giftedTalentedAccess: [
      { group: 'Black/African American', populationPct: 36.0, giftedPct: 14.2 },
      { group: 'Hispanic/Latino', populationPct: 46.0, giftedPct: 22.4 },
      { group: 'White', populationPct: 10.0, giftedPct: 28.1 },
      { group: 'Asian', populationPct: 5.0, giftedPct: 32.4 },
    ],
    trendByGroup: [
      { period: '2022-23', groups: { 'Black': 38.2, 'Hispanic': 42.1, 'White': 65.4, 'Asian': 72.8 } },
      { period: '2023-24', groups: { 'Black': 40.1, 'Hispanic': 44.8, 'White': 67.2, 'Asian': 74.1 } },
      { period: '2024-25', groups: { 'Black': 41.8, 'Hispanic': 46.4, 'White': 69.8, 'Asian': 76.2 } },
      { period: '2025-26', groups: { 'Black': 42.8, 'Hispanic': 48.4, 'White': 72.1, 'Asian': 78.4 } },
    ],
    _demo: true,
  };
}

export function getMockPostsecondaryDashboard(): PostsecondaryDashboard {
  return {
    summary: { totalSeniors: 308, collegeReady: 188, careerReady: 142, dualReady: 98 },
    industryCertifications: [
      { name: 'CompTIA IT Fundamentals', earned: 42, inProgress: 18, total: 60 },
      { name: 'CNA (Certified Nursing Asst.)', earned: 28, inProgress: 12, total: 40 },
      { name: 'ServSafe Food Handler', earned: 35, inProgress: 8, total: 43 },
      { name: 'Adobe Certified Professional', earned: 18, inProgress: 14, total: 32 },
      { name: 'OSHA 10-Hour Safety', earned: 22, inProgress: 6, total: 28 },
    ],
    dualEnrollment: { enrolled: 84, creditsEarned: 412, avgGrade: 3.2, total: 308 },
    fafsaCompletion: { completed: 184, inProgress: 62, notStarted: 62, deadline: '2026-06-30' },
    scholarshipApplications: { total: 892, awarded: 124, totalAmount: 2_840_000 },
    actSatScores: [
      { subject: 'English', avgScore: 21.8, benchmark: 18, meetingBenchmark: 218 },
      { subject: 'Math', avgScore: 20.4, benchmark: 22, meetingBenchmark: 164 },
      { subject: 'Reading', avgScore: 22.1, benchmark: 22, meetingBenchmark: 192 },
      { subject: 'Science', avgScore: 21.2, benchmark: 23, meetingBenchmark: 156 },
      { subject: 'Composite', avgScore: 21.4, benchmark: 21, meetingBenchmark: 188 },
    ],
    collegeAcceptances: { applied: 248, accepted: 218, enrolled: 0 },
    careerPathways: [
      { pathway: 'Health Sciences', enrolled: 62, certifications: 28, internships: 18 },
      { pathway: 'Information Technology', enrolled: 48, certifications: 42, internships: 12 },
      { pathway: 'Business & Finance', enrolled: 38, certifications: 14, internships: 22 },
      { pathway: 'Education & Training', enrolled: 24, certifications: 8, internships: 14 },
      { pathway: 'Arts & Communication', enrolled: 32, certifications: 18, internships: 8 },
    ],
    _demo: true,
  };
}
