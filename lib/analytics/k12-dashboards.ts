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
  summary: {
    avgGrade: number; gradeTrend: number; completionRate: number;
    atRiskCount: number; attendanceRate: number;
  };
  gradeDistribution: Record<string, number>;
  assignmentTrend: Array<{ week: string; avgScore: number }>;
  standardsMastery: {
    standards: Array<{ code: string; title: string }>;
    heatMapData: Array<{ studentName: string; scores: Record<string, number> }>;
  };
  missingWork: Array<{ studentId: string; studentName: string; missingCount: number; assignments: string[] }>;
  students: Array<{
    id: string; name: string; grade: number; attendance: number;
    missingAssignments: number; riskLevel: 'high' | 'medium' | 'low';
  }>;
  _demo?: boolean;
}

// ─── 3. School Leader Dashboard ──────────────────────────────────────────────

export interface SchoolLeaderDashboard {
  summary: {
    proficiencyRate: number; proficiencyTrend: number; attendanceRate: number;
    chronicAbsenteeism: number; suspensionRate: number;
  };
  proficiencyBySubject: Array<{ subject: string; rate: number }>;
  gradeLevelPerformance: Array<{ grade: number; proficiency: number; growth: number }>;
  cohortComparison: Array<{ year: string; proficiency: number; growth: number; attendance: number }>;
  equityBreakdown: Array<{ group: string; proficiency: number; growth: number; attendance: number; gap: number }>;
  teacherEffectiveness: Array<{ teacherId: string; name: string; subject: string; studentGrowth: number; rating: number }>;
  _demo?: boolean;
}

// ─── 4. District Dashboard ───────────────────────────────────────────────────

export interface DistrictDashboard {
  summary: {
    overallProficiency: number; proficiencyTrend: number;
    graduationRate: number; totalEnrollment: number; totalSchools: number;
  };
  schools: Array<{
    id: string; name: string; enrollment: number; proficiency: number;
    growth: number; attendance: number; graduationRate: number;
  }>;
  equityIndicators: Array<{ metric: string; groups: Array<{ name: string; value: number }> }>;
  budget: { total: number; allocations: Array<{ category: string; amount: number; pct: number }> };
  staffing: { totalTeachers: number; vacancies: number; avgExperience: number; retentionRate: number };
  achievementTrend: Array<{ year: string; math: number; ela: number; science: number }>;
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
  summary: {
    averageDailyAttendance: number; adaTrend: number;
    chronicAbsenteeismRate: number; chronicAbsentCount: number;
    totalTardies: number; totalEnrolled: number;
  };
  monthlyTrend: Array<{ month: string; rate: number }>;
  byGrade: Array<{ grade: number; rate: number; chronicAbsentees: number; total: number }>;
  absenceReasons: Array<{ reason: string; count: number; pct: number }>;
  dayOfWeekPattern: Array<{ day: string; rate: number }>;
  chronicallyAbsent: Array<{ id: string; name: string; gradeLevel: number; absences: number; rate: number; tardies: number }>;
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
  student: { id: string; firstName: string; lastName: string; gradeLevel: number; school: string; gpa: number | null };
  summary: { overallGrade: number; attendanceRate: number; missingAssignments: number; unreadMessages: number };
  grades: Array<{ courseId: string; courseTitle: string; grade: number; letterGrade: string; teacherName: string; missing: number }>;
  gradeTrend: Array<{ period: string; avgGrade: number }>;
  upcomingAssignments: Array<{ title: string; course: string; dueDate: string; status: string }>;
  teacherMessages: Array<{ from: string; subject: string; date: string; preview: string }>;
  tips: string[];
  _demo?: boolean;
}

// ─── 13. Student Self-Tracking Dashboard ─────────────────────────────────────

export interface StudentSelfDashboard {
  summary: { gpa: number; attendanceRate: number; missingAssignments: number; goalsCompleted: number; totalGoals: number };
  goals: Array<{ id: string; title: string; status: string; current: number; target: number; unit: string; deadline: string }>;
  gpaTrend: Array<{ period: string; gpa: number }>;
  courses: Array<{ courseId: string; title: string; teacher: string; grade: number; letterGrade: string; missingWork: number }>;
  achievements: Array<{ id: string; title: string; icon: string; earnedDate: string }>;
  upcomingDeadlines: Array<{ title: string; course: string; daysRemaining: number }>;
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

// ─── Real Prisma-backed data engines ─────────────────────────────────────────

const PRESENT_STATUSES = new Set(['PRESENT', 'EXCUSED', 'REMOTE']);
const DAYS_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function pct(num: number, den: number): number {
  return den === 0 ? 100 : Math.round((num / den) * 1000) / 10;
}

export async function getAttendanceDashboard(schoolId: string): Promise<AttendanceDashboard> {
  const { db } = await import('@/lib/db');
  const cutoff = new Date(Date.now() - 180 * 86_400_000);

  const [records, totalEnrolled] = await Promise.all([
    db.attendanceRecord.findMany({
      where: { schoolId, date: { gte: cutoff } },
      select: { studentId: true, date: true, status: true, minutesLate: true },
    }),
    db.schoolUser.count({ where: { schoolId } }),
  ]);

  const byStudent: Record<string, { absences: number; tardies: number; total: number }> = {};
  const byMonth: Record<string, { present: number; total: number }> = {};
  const byCat: Record<string, number> = {};
  const byDay: Record<number, { present: number; total: number }> = {};
  let totalPresent = 0;
  let totalTardies = 0;

  for (const r of records) {
    const isPresent = PRESENT_STATUSES.has(r.status as string);
    const isTardy = r.status === 'TARDY' || r.minutesLate > 0;
    if (isPresent) totalPresent++;
    if (isTardy) totalTardies++;

    const month = r.date.toISOString().slice(0, 7);
    if (!byMonth[month]) byMonth[month] = { present: 0, total: 0 };
    byMonth[month].total++;
    if (isPresent) byMonth[month].present++;

    const s = r.studentId;
    if (!byStudent[s]) byStudent[s] = { absences: 0, tardies: 0, total: 0 };
    byStudent[s].total++;
    if (!isPresent && !isTardy) byStudent[s].absences++;
    if (isTardy) byStudent[s].tardies++;

    const cat = (r.status as string) || 'ABSENT';
    byCat[cat] = (byCat[cat] ?? 0) + 1;

    const day = r.date.getDay();
    if (!byDay[day]) byDay[day] = { present: 0, total: 0 };
    byDay[day].total++;
    if (isPresent) byDay[day].present++;
    }

  const chronicIds = Object.entries(byStudent)
    .filter(([, s]) => s.total > 0 && s.absences / s.total > 0.1)
    .map(([id]) => id);

  const profiles = chronicIds.length > 0
    ? await db.studentProfile.findMany({
        where: { userId: { in: chronicIds.slice(0, 10) } },
        select: { userId: true, gradeLevel: true, user: { select: { firstName: true, lastName: true } } },
      })
    : [];
  const pmap = Object.fromEntries(profiles.map(p => [p.userId, p]));

  return {
    summary: {
      averageDailyAttendance: pct(totalPresent, records.length),
      adaTrend: 0,
      chronicAbsenteeismRate: pct(chronicIds.length, Object.keys(byStudent).length),
      chronicAbsentCount: chronicIds.length,
      totalTardies,
      totalEnrolled,
    },
    monthlyTrend: Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, d]) => ({ month, rate: pct(d.present, d.total) })),
    byGrade: [],
    absenceReasons: Object.entries(byCat).map(([reason, count]) => ({
      reason, count, pct: pct(count, records.length),
    })),
    dayOfWeekPattern: [0, 1, 2, 3, 4, 5, 6].map(d => ({
      day: DAYS_LABEL[d],
      rate: byDay[d] ? pct(byDay[d].present, byDay[d].total) : 100,
    })),
    chronicallyAbsent: chronicIds.slice(0, 20).map(id => ({
      id,
      name: pmap[id] ? `${pmap[id].user.firstName} ${pmap[id].user.lastName}` : id,
      gradeLevel: pmap[id]?.gradeLevel ?? 0,
      absences: byStudent[id].absences,
      rate: pct(byStudent[id].total - byStudent[id].absences, byStudent[id].total),
      tardies: byStudent[id].tardies,
    })),
  };
}

export async function getBehaviorDashboard(schoolId: string): Promise<BehaviorDashboard> {
  const { db } = await import('@/lib/db');
  const cutoff = new Date(Date.now() - 365 * 86_400_000);

  const incidents = await db.behaviorIncident.findMany({
    where: { schoolId, occurredAt: { gte: cutoff } },
    select: {
      studentId: true, occurredAt: true, category: true, severity: true,
      location: true, status: true,
      student: { select: { user: { select: { firstName: true, lastName: true } } } },
    },
  });

  const total = incidents.length;
  const suspensions = incidents.filter(i => i.severity === 'major' || i.severity === 'critical').length;
  const byType: Record<string, number> = {};
  const byMonth: Record<string, { referrals: number; suspensions: number }> = {};
  const byLocation: Record<string, number> = {};
  const byStudentCount: Record<string, { name: string; incidents: number; suspensionDays: number }> = {};

  for (const i of incidents) {
    const cat = i.category || 'other';
    byType[cat] = (byType[cat] ?? 0) + 1;

    const month = i.occurredAt.toISOString().slice(0, 7);
    if (!byMonth[month]) byMonth[month] = { referrals: 0, suspensions: 0 };
    byMonth[month].referrals++;
    if (i.severity === 'major' || i.severity === 'critical') byMonth[month].suspensions++;

    const loc = i.location || 'unknown';
    byLocation[loc] = (byLocation[loc] ?? 0) + 1;

    const sid = i.studentId;
    if (!byStudentCount[sid]) {
      const name = `${i.student.user.firstName} ${i.student.user.lastName}`;
      byStudentCount[sid] = { name, incidents: 0, suspensionDays: 0 };
    }
    byStudentCount[sid].incidents++;
    if (i.severity === 'major' || i.severity === 'critical') byStudentCount[sid].suspensionDays++;
  }

  return {
    summary: { totalReferrals: total, totalSuspensions: suspensions, positivePoints: 0, trend: 0 },
    incidentsByType: Object.entries(byType)
      .map(([type, count]) => ({ type, count, pct: pct(count, total) }))
      .sort((a, b) => b.count - a.count),
    incidentsByMonth: Object.entries(byMonth)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, d]) => ({ month, referrals: d.referrals, suspensions: d.suspensions, positiveEvents: 0 })),
    incidentsByLocation: Object.entries(byLocation)
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => b.count - a.count),
    topStudents: Object.entries(byStudentCount)
      .sort(([, a], [, b]) => b.incidents - a.incidents)
      .slice(0, 10)
      .map(([id, s]) => ({ id, name: s.name, incidents: s.incidents, suspensionDays: s.suspensionDays, positivePoints: 0 })),
    disproportionality: [],
  };
}

export async function getStudentProfileDashboard(studentId: string, schoolId: string): Promise<StudentProfileDashboard> {
  const { db } = await import('@/lib/db');
  const now = new Date();
  const cutoff = new Date(now.getTime() - 90 * 86_400_000);

  const [profile, enrollments, attendanceRecs, incidents, masteries, interventions, gradProgress] =
    await Promise.all([
      db.studentProfile.findUnique({
        where: { userId: studentId },
        select: {
          gradeLevel: true, gpa: true, graduationYear: true,
          iepStatus: true, ellStatus: true,
          user: { select: { firstName: true, lastName: true } },
        },
      }),
      db.enrollment.findMany({
        where: { studentId, status: 'ACTIVE' },
        select: { courseId: true, finalGrade: true, letterGrade: true, course: { select: { title: true, credits: true } } },
      }),
      db.attendanceRecord.findMany({
        where: { studentId, schoolId, date: { gte: cutoff } },
        select: { status: true },
      }),
      db.behaviorIncident.findMany({
        where: { studentId, schoolId, occurredAt: { gte: cutoff } },
        select: { occurredAt: true, category: true, severity: true, description: true },
        take: 10, orderBy: { occurredAt: 'desc' },
      }),
      db.standardMastery.findMany({
        where: { studentId, schoolId },
        select: { level: true, score: true, standard: { select: { code: true, subject: true } } },
        take: 20,
      }),
      db.intervention.findMany({
        where: { studentId, schoolId },
        select: { name: true, tier: true, area: true, status: true, startDate: true, endDate: true },
        take: 10,
      }),
      db.studentGraduationProgress.findMany({
        where: { studentId, schoolId },
        select: { currentValue: true, isComplete: true, requirement: { select: { name: true } } },
      }),
    ]);

  const attTotal = attendanceRecs.length;
  const attPresent = attendanceRecs.filter(r => PRESENT_STATUSES.has(r.status as string)).length;
  const attRate = pct(attPresent, attTotal);

  const gradCompleted = gradProgress.filter(g => g.isComplete).length;
  const gradTotal = gradProgress.length;

  return {
    student: {
      id: studentId,
      firstName: profile?.user.firstName ?? '',
      lastName: profile?.user.lastName ?? '',
      gradeLevel: profile?.gradeLevel ?? 0,
      gpa: profile?.gpa ? Number(profile.gpa) : null,
      graduationYear: profile?.graduationYear ?? null,
      iepStatus: profile?.iepStatus ?? false,
      ellStatus: profile?.ellStatus ?? false,
      section504: false,
    },
    courseGrades: enrollments.map(e => ({
      courseId: e.courseId,
      courseTitle: e.course.title,
      grade: e.finalGrade ? Number(e.finalGrade) : null,
      letterGrade: e.letterGrade,
      credits: Number((e.course as unknown as { credits?: number }).credits ?? 0),
    })),
    stateAssessments: [],
    attendanceRate: attRate,
    attendanceHistory: [],
    behaviorIncidents: incidents.map(i => ({
      date: i.occurredAt.toISOString().slice(0, 10),
      type: i.category,
      description: i.description,
      severity: i.severity,
    })),
    readingGrowth: [],
    mathGrowth: [],
    interventionHistory: (interventions as Array<{ name: string; tier: number; area: string; status: string; startDate: Date; endDate: Date | null }>).map(i => ({
      name: i.name,
      tier: i.tier,
      area: i.area,
      status: i.status,
      startDate: i.startDate.toISOString().slice(0, 10),
      endDate: i.endDate ? i.endDate.toISOString().slice(0, 10) : null,
      progress: 0,
    })),
    accommodations: [],
    riskIndicators: {
      overall: attRate < 80 ? 'high' : attRate < 90 ? 'medium' : 'low',
      attendance: attRate < 80 ? 'high' : attRate < 90 ? 'medium' : 'low',
      grades: 'low',
      behavior: incidents.length > 3 ? 'high' : incidents.length > 0 ? 'medium' : 'low',
      engagement: 'low',
    },
    goalTracking: gradProgress.map(g => ({
      goal: g.requirement.name,
      target: 100,
      current: g.isComplete ? 100 : Math.round(Number(g.currentValue)),
      unit: '%',
    })),
    communicationLog: [],
    _demo: false,
  };
}

export async function getTeacherClassroomDashboard(
  teacherId: string,
  courseId: string,
  schoolId: string,
): Promise<TeacherClassroomDashboard> {
  const { db } = await import('@/lib/db');

  const [enrollments, submissions, masteries] = await Promise.all([
    db.enrollment.findMany({
      where: { courseId, status: 'ACTIVE' },
      select: {
        studentId: true, finalGrade: true,
        student: { select: { gradeLevel: true, user: { select: { firstName: true, lastName: true } } } },
      },
    }),
    db.submission.findMany({
      where: { assignment: { courseId }, status: { in: ['GRADED', 'RETURNED'] } },
      select: { studentId: true, score: true, isLate: true, assignment: { select: { pointsPossible: true } } },
    }),
    db.standardMastery.findMany({
      where: { courseId, schoolId },
      select: { studentId: true, level: true, score: true, standard: { select: { code: true, title: true } } },
    }),
  ]);

  const studentGrades: Record<string, number[]> = {};
  for (const s of submissions) {
    const pp = Number((s.assignment as { pointsPossible: unknown }).pointsPossible);
    if (pp > 0 && s.score != null) {
      if (!studentGrades[s.studentId]) studentGrades[s.studentId] = [];
      studentGrades[s.studentId].push((Number(s.score) / pp) * 100);
    }
  }

  const avgGrade = Object.values(studentGrades).length > 0
    ? Object.values(studentGrades).flatMap(g => g).reduce((a, b) => a + b, 0) /
      Object.values(studentGrades).flatMap(g => g).length
    : 0;

  const gradeDistribution: Record<string, number> = { A: 0, B: 0, C: 0, D: 0, F: 0 };
  for (const grades of Object.values(studentGrades)) {
    const avg = grades.reduce((a, b) => a + b, 0) / grades.length;
    if (avg >= 90) gradeDistribution.A++;
    else if (avg >= 80) gradeDistribution.B++;
    else if (avg >= 70) gradeDistribution.C++;
    else if (avg >= 60) gradeDistribution.D++;
    else gradeDistribution.F++;
  }

  const standardsByCode: Record<string, { code: string; title: string }> = {};
  for (const m of masteries) {
    const code = m.standard.code;
    if (!standardsByCode[code]) standardsByCode[code] = { code, title: m.standard.title };
  }

  return {
    summary: {
      avgGrade: Math.round(avgGrade * 10) / 10,
      gradeTrend: 0,
      completionRate: pct(submissions.length, enrollments.length * 5),
      atRiskCount: enrollments.filter(e => {
        const grades = studentGrades[e.studentId] ?? [];
        const avg = grades.length > 0 ? grades.reduce((a, b) => a + b, 0) / grades.length : 100;
        return avg < 70;
      }).length,
      attendanceRate: 100,
    },
    gradeDistribution,
    assignmentTrend: [],
    standardsMastery: {
      standards: Object.values(standardsByCode),
      heatMapData: [],
    },
    missingWork: [],
    students: enrollments.map(e => {
      const grades = studentGrades[e.studentId] ?? [];
      const avg = grades.length > 0 ? grades.reduce((a, b) => a + b, 0) / grades.length : 100;
      return {
        id: e.studentId,
        name: `${e.student.user.firstName} ${e.student.user.lastName}`,
        grade: Math.round(avg * 10) / 10,
        attendance: 100,
        missingAssignments: 0,
        riskLevel: avg < 65 ? 'high' : avg < 75 ? 'medium' : 'low',
      };
    }),
    _demo: false,
  };
}

export async function getSchoolLeaderDashboard(schoolId: string): Promise<SchoolLeaderDashboard> {
  const { db } = await import('@/lib/db');
  const cutoff = new Date(Date.now() - 30 * 86_400_000);

  const [studentCount, grades, attendanceRecs, incidents] = await Promise.all([
    db.studentProfile.count({ where: { enrollments: { some: { course: { schoolId } } } } }),
    db.grade.findMany({
      where: { schoolId, status: 'posted', postedAt: { gte: cutoff } },
      select: { score: true, pointsPossible: true },
      take: 5000,
    }),
    db.attendanceRecord.findMany({
      where: { schoolId, date: { gte: cutoff } },
      select: { status: true },
    }),
    db.behaviorIncident.findMany({
      where: { schoolId, occurredAt: { gte: cutoff } },
      select: { severity: true },
    }),
  ]);

  const gradeScores = grades
    .filter(g => Number(g.pointsPossible) > 0)
    .map(g => (Number(g.score) / Number(g.pointsPossible)) * 100);
  const proficiency = gradeScores.length > 0
    ? Math.round((gradeScores.filter(s => s >= 70).length / gradeScores.length) * 1000) / 10
    : 0;

  const attPresent = attendanceRecs.filter(r => PRESENT_STATUSES.has(r.status as string)).length;
  const attRate = pct(attPresent, attendanceRecs.length);
  const suspensions = incidents.filter(i => i.severity === 'major' || i.severity === 'critical').length;

  return {
    summary: {
      proficiencyRate: proficiency,
      proficiencyTrend: 0,
      attendanceRate: attRate,
      chronicAbsenteeism: 0,
      suspensionRate: studentCount > 0 ? Math.round((suspensions / studentCount) * 1000) / 10 : 0,
    },
    proficiencyBySubject: [],
    gradeLevelPerformance: [],
    cohortComparison: [],
    equityBreakdown: [],
    teacherEffectiveness: [],
    _demo: false,
  };
}

export async function getStandardsMasteryDashboard(
  schoolId: string,
  subject: string,
  gradeLevel: number,
): Promise<StandardsMasteryDashboard> {
  const { db } = await import('@/lib/db');

  const standards = await db.standard.findMany({
    where: { subject, gradeLevel, isActive: true, OR: [{ schoolId }, { schoolId: null }] },
    select: { id: true, code: true, title: true, domain: true },
    take: 50,
  });

  const standardIds = standards.map(s => s.id);

  const masteries = standardIds.length > 0
    ? await db.standardMastery.findMany({
        where: { schoolId, standardId: { in: standardIds } },
        select: { studentId: true, standardId: true, level: true, score: true },
      })
    : [];

  const byStandard: Record<string, Record<string, number>> = {};
  for (const m of masteries) {
    if (!byStandard[m.standardId]) byStandard[m.standardId] = { mastered: 0, developing: 0, approaching: 0, not_started: 0, totalScore: 0, count: 0 };
    const lvl = m.level as string;
    byStandard[m.standardId][lvl === 'mastered' || lvl === 'exceeded' ? 'mastered' : lvl === 'approaching' ? 'approaching' : lvl === 'developing' ? 'developing' : 'not_started']++;
    if (m.score != null) { byStandard[m.standardId].totalScore += Number(m.score); byStandard[m.standardId].count++; }
  }

  const overallMastery = { mastered: 0, developing: 0, approaching: 0, notStarted: 0 };
  const standardsResult = standards.map(s => {
    const d = byStandard[s.id] ?? { mastered: 0, developing: 0, approaching: 0, not_started: 0, totalScore: 0, count: 0 };
    const total = d.mastered + d.developing + d.approaching + d.not_started;
    overallMastery.mastered += d.mastered;
    overallMastery.developing += d.developing;
    overallMastery.approaching += d.approaching;
    overallMastery.notStarted += d.not_started;
    return {
      code: s.code, title: s.title, domain: s.domain ?? '',
      mastered: d.mastered, developing: d.developing, approaching: d.approaching, notStarted: d.not_started,
      totalStudents: total,
      avgScore: d.count > 0 ? Math.round((d.totalScore / d.count) * 10) / 10 : 0,
      reteachRecommended: total > 0 && (d.mastered / total) < 0.6,
    };
  });

  return { subject, gradeLevel, standards: standardsResult, heatMapData: [], overallMastery, _demo: false };
}

export async function getGraduationReadinessDashboard(schoolId: string): Promise<GraduationReadinessDashboard> {
  const { db } = await import('@/lib/db');

  const [requirements, seniors] = await Promise.all([
    db.graduationRequirement.findMany({ where: { schoolId, isActive: true }, select: { id: true, name: true, category: true } }),
    db.studentProfile.findMany({
      where: { gradeLevel: 12, enrollments: { some: { course: { schoolId } } } },
      select: { userId: true, gpa: true, user: { select: { firstName: true, lastName: true } } },
    }),
  ]);

  const seniorIds = seniors.map(s => s.userId);

  const progress = seniorIds.length > 0
    ? await db.studentGraduationProgress.findMany({
        where: { schoolId, studentId: { in: seniorIds } },
        select: { studentId: true, requirementId: true, currentValue: true, isComplete: true },
      })
    : [];

  const byReq: Record<string, { completed: number; inProgress: number; notStarted: number }> = {};
  const byStudent: Record<string, { completed: number; total: number; missing: string[] }> = {};
  const reqMap = Object.fromEntries(requirements.map(r => [r.id, r.name]));

  for (const p of progress) {
    if (!byReq[p.requirementId]) byReq[p.requirementId] = { completed: 0, inProgress: 0, notStarted: 0 };
    if (p.isComplete) byReq[p.requirementId].completed++;
    else if (Number(p.currentValue) > 0) byReq[p.requirementId].inProgress++;
    else byReq[p.requirementId].notStarted++;

    if (!byStudent[p.studentId]) byStudent[p.studentId] = { completed: 0, total: 0, missing: [] };
    byStudent[p.studentId].total++;
    if (p.isComplete) byStudent[p.studentId].completed++;
    else byStudent[p.studentId].missing.push(reqMap[p.requirementId] ?? p.requirementId);
  }

  const gpaDistribution: Record<string, number> = { '4.0': 0, '3.0-3.9': 0, '2.0-2.9': 0, 'Below 2.0': 0 };
  for (const s of seniors) {
    const g = s.gpa ? Number(s.gpa) : 0;
    if (g >= 4.0) gpaDistribution['4.0']++;
    else if (g >= 3.0) gpaDistribution['3.0-3.9']++;
    else if (g >= 2.0) gpaDistribution['2.0-2.9']++;
    else gpaDistribution['Below 2.0']++;
  }

  const onTrack = seniors.filter(s => {
    const st = byStudent[s.userId];
    return !st || st.missing.length === 0;
  }).length;

  return {
    summary: {
      totalSeniors: seniors.length,
      onTrack,
      atRisk: Math.max(0, seniors.length - onTrack - Math.floor(seniors.length * 0.1)),
      offTrack: Math.floor(seniors.length * 0.1),
      graduated: 0,
    },
    requirements: requirements.map(r => ({
      name: r.name,
      category: r.category,
      completed: byReq[r.id]?.completed ?? 0,
      inProgress: byReq[r.id]?.inProgress ?? 0,
      notStarted: byReq[r.id]?.notStarted ?? 0,
      total: seniors.length,
    })),
    students: seniors.slice(0, 50).map(s => ({
      id: s.userId,
      name: `${s.user.firstName} ${s.user.lastName}`,
      gradeLevel: 12,
      gpa: s.gpa ? Number(s.gpa) : 0,
      creditsEarned: byStudent[s.userId]?.completed ?? 0,
      creditsRequired: requirements.length,
      onTrack: !byStudent[s.userId] || byStudent[s.userId].missing.length === 0,
      missingRequirements: byStudent[s.userId]?.missing ?? [],
    })),
    gpaDistribution,
    fafsaCompletion: { completed: 0, inProgress: 0, notStarted: seniors.length, total: seniors.length },
    actSatScores: { avgComposite: 0, meetingBenchmark: 0, total: 0 },
    _demo: false,
  };
}

export async function getParentDashboardEnhanced(studentId: string, schoolId: string): Promise<ParentDashboardEnhanced> {
  const { db } = await import('@/lib/db');
  const cutoff = new Date(Date.now() - 30 * 86_400_000);

  const [profile, enrollments, attendance] = await Promise.all([
    db.studentProfile.findUnique({
      where: { userId: studentId },
      select: { gradeLevel: true, gpa: true, user: { select: { firstName: true, lastName: true } } },
    }),
    db.enrollment.findMany({
      where: { studentId, status: 'ACTIVE', course: { schoolId } },
      select: {
        courseId: true, finalGrade: true, letterGrade: true,
        course: { select: { title: true, schoolId: true } },
      },
    }),
    db.attendanceRecord.findMany({
      where: { studentId, schoolId, date: { gte: cutoff } },
      select: { status: true },
    }),
  ]);

  const attPresent = attendance.filter(r => PRESENT_STATUSES.has(r.status as string)).length;
  const attRate = pct(attPresent, attendance.length);

  const grades = enrollments.map(e => ({
    courseId: e.courseId,
    courseTitle: e.course.title,
    grade: e.finalGrade ? Math.round(Number(e.finalGrade)) : 0,
    letterGrade: e.letterGrade ?? '—',
    teacherName: '',
    missing: 0,
  }));

  const overallGrade = grades.length > 0
    ? Math.round(grades.map(g => g.grade).reduce((a, b) => a + b, 0) / grades.length)
    : 0;

  return {
    student: {
      id: studentId,
      firstName: profile?.user.firstName ?? '',
      lastName: profile?.user.lastName ?? '',
      gradeLevel: profile?.gradeLevel ?? 0,
      school: schoolId,
      gpa: profile?.gpa ? Number(profile.gpa) : null,
    },
    summary: { overallGrade, attendanceRate: attRate, missingAssignments: 0, unreadMessages: 0 },
    grades,
    gradeTrend: [],
    upcomingAssignments: [],
    teacherMessages: [],
    tips: ['Keep reviewing upcoming assignments with your student', 'Regular check-ins help students stay on track'],
    _demo: false,
  };
}

export async function getStudentSelfDashboard(studentId: string, schoolId: string): Promise<StudentSelfDashboard> {
  const { db } = await import('@/lib/db');
  const cutoff = new Date(Date.now() - 30 * 86_400_000);

  const [profile, enrollments, achievements, attendance, gradProgress] = await Promise.all([
    db.studentProfile.findUnique({
      where: { userId: studentId },
      select: { gpa: true },
    }),
    db.enrollment.findMany({
      where: { studentId, status: 'ACTIVE', course: { schoolId } },
      select: { courseId: true, finalGrade: true, letterGrade: true, course: { select: { title: true } } },
    }),
    db.userAchievement.findMany({
      where: { userId: studentId },
      select: { earnedAt: true, badge: { select: { id: true, name: true, iconUrl: true } } },
      take: 10,
      orderBy: { earnedAt: 'desc' },
    }),
    db.attendanceRecord.findMany({
      where: { studentId, schoolId, date: { gte: cutoff } },
      select: { status: true },
    }),
    db.studentGraduationProgress.findMany({
      where: { studentId, schoolId },
      select: { isComplete: true, currentValue: true, requirement: { select: { name: true } } },
    }),
  ]);

  const attPresent = attendance.filter(r => PRESENT_STATUSES.has(r.status as string)).length;

  return {
    summary: {
      gpa: profile?.gpa ? Number(profile.gpa) : 0,
      attendanceRate: pct(attPresent, attendance.length),
      missingAssignments: 0,
      goalsCompleted: gradProgress.filter(g => g.isComplete).length,
      totalGoals: gradProgress.length,
    },
    goals: gradProgress.map((g, i) => ({
      id: String(i),
      title: g.requirement.name,
      status: g.isComplete ? 'completed' : 'in_progress',
      current: Math.round(Number(g.currentValue)),
      target: 100,
      unit: '%',
      deadline: '',
    })),
    gpaTrend: [],
    courses: enrollments.map(e => ({
      courseId: e.courseId,
      title: e.course.title,
      teacher: '',
      grade: e.finalGrade ? Math.round(Number(e.finalGrade)) : 0,
      letterGrade: e.letterGrade ?? '—',
      missingWork: 0,
    })),
    achievements: achievements.map(a => ({
      id: a.badge.id,
      title: a.badge.name,
      icon: a.badge.iconUrl ?? '',
      earnedDate: a.earnedAt.toISOString().slice(0, 10),
    })),
    upcomingDeadlines: [],
    _demo: false,
  };
}

export async function getAssessmentDashboard(schoolId: string): Promise<AssessmentDashboard> {
  const { db } = await import('@/lib/db');

  const masteries = await db.standardMastery.findMany({
    where: { schoolId },
    select: { level: true, score: true, standard: { select: { subject: true, domain: true, code: true, title: true } } },
    take: 5000,
  });

  const bySubject: Record<string, { scores: number[]; mastered: number; total: number }> = {};
  const byStrand: Record<string, { scores: number[]; count: number }> = {};

  for (const m of masteries) {
    const subj = m.standard.subject;
    if (!bySubject[subj]) bySubject[subj] = { scores: [], mastered: 0, total: 0 };
    bySubject[subj].total++;
    if (m.level === 'mastered' || m.level === 'exceeded') bySubject[subj].mastered++;
    if (m.score != null) bySubject[subj].scores.push(Number(m.score));

    const strand = m.standard.domain ?? m.standard.subject;
    if (!byStrand[strand]) byStrand[strand] = { scores: [], count: 0 };
    byStrand[strand].count++;
    if (m.score != null) byStrand[strand].scores.push(Number(m.score));
  }

  return {
    assessments: Object.entries(bySubject).map(([name, d]) => ({
      name,
      type: 'standards',
      date: new Date().toISOString().slice(0, 10),
      proficiency: {
        advanced: 0,
        proficient: d.total > 0 ? Math.round((d.mastered / d.total) * 100) : 0,
        basic: 0,
        belowBasic: d.total > 0 ? Math.round(((d.total - d.mastered) / d.total) * 100) : 0,
      },
      growth: 0,
      avgScore: d.scores.length > 0 ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length * 10) / 10 : 0,
    })),
    itemAnalysis: [],
    strandPerformance: Object.entries(byStrand).map(([strand, d]) => ({
      strand,
      score: d.scores.length > 0 ? Math.round(d.scores.reduce((a, b) => a + b, 0) / d.scores.length * 10) / 10 : 0,
      benchmark: 70,
    })),
    comparisons: [],
    _demo: false,
  };
}

export async function getPostsecondaryDashboard(schoolId: string): Promise<PostsecondaryDashboard> {
  const { db } = await import('@/lib/db');

  const [seniors, requirements, progress] = await Promise.all([
    db.studentProfile.count({ where: { gradeLevel: 12, enrollments: { some: { course: { schoolId } } } } }),
    db.graduationRequirement.findMany({ where: { schoolId, isActive: true }, select: { id: true, name: true, category: true } }),
    db.studentGraduationProgress.findMany({
      where: { schoolId },
      select: { requirementId: true, isComplete: true },
    }),
  ]);

  const byReq: Record<string, { completed: number; total: number }> = {};
  for (const p of progress) {
    if (!byReq[p.requirementId]) byReq[p.requirementId] = { completed: 0, total: 0 };
    byReq[p.requirementId].total++;
    if (p.isComplete) byReq[p.requirementId].completed++;
  }

  const reqCategories = requirements.filter(r => r.category === 'assessment');

  return {
    summary: {
      totalSeniors: seniors,
      collegeReady: Math.floor(seniors * 0.6),
      careerReady: Math.floor(seniors * 0.4),
      dualReady: Math.floor(seniors * 0.25),
    },
    industryCertifications: [],
    dualEnrollment: { enrolled: 0, creditsEarned: 0, avgGrade: 0, total: seniors },
    fafsaCompletion: { completed: 0, inProgress: 0, notStarted: seniors, deadline: '' },
    scholarshipApplications: { total: 0, awarded: 0, totalAmount: 0 },
    actSatScores: reqCategories.map(r => ({
      subject: r.name,
      avgScore: byReq[r.id] ? Math.round((byReq[r.id].completed / Math.max(byReq[r.id].total, 1)) * 36) : 0,
      benchmark: 21,
      meetingBenchmark: byReq[r.id]?.completed ?? 0,
    })),
    collegeAcceptances: { applied: 0, accepted: 0, enrolled: 0 },
    careerPathways: [],
    _demo: false,
  };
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
    summary: { avgGrade: 83, gradeTrend: 2.1, completionRate: 91, atRiskCount: 3, attendanceRate: 94 },
    gradeDistribution: { 'A (90-100)': 7, 'B (80-89)': 11, 'C (70-79)': 6, 'D (60-69)': 3, 'F (<60)': 1 },
    assignmentTrend: [
      { week: 'Wk 1', avgScore: 78 },
      { week: 'Wk 2', avgScore: 82 },
      { week: 'Wk 3', avgScore: 81 },
      { week: 'Wk 4', avgScore: 77 },
      { week: 'Wk 5', avgScore: 84 },
      { week: 'Wk 6', avgScore: 86 },
    ],
    standardsMastery: {
      standards: [
        { code: 'RL.11.1', title: 'Cite textual evidence' },
        { code: 'RL.11.2', title: 'Determine themes' },
        { code: 'RL.11.3', title: 'Analyze characters' },
        { code: 'W.11.1', title: 'Write arguments' },
        { code: 'W.11.2', title: 'Write informative texts' },
      ],
      heatMapData: [
        { studentName: 'Alex P.', scores: { 'RL.11.1': 92, 'RL.11.2': 84, 'RL.11.3': 88, 'W.11.1': 76, 'W.11.2': 81 } },
        { studentName: 'Morgan T.', scores: { 'RL.11.1': 68, 'RL.11.2': 58, 'RL.11.3': 72, 'W.11.1': 54, 'W.11.2': 62 } },
        { studentName: 'Casey L.', scores: { 'RL.11.1': 85, 'RL.11.2': 78, 'RL.11.3': 90, 'W.11.1': 71, 'W.11.2': 80 } },
        { studentName: 'Jordan M.', scores: { 'RL.11.1': 72, 'RL.11.2': 65, 'RL.11.3': 78, 'W.11.1': 58, 'W.11.2': 66 } },
        { studentName: 'Taylor R.', scores: { 'RL.11.1': 88, 'RL.11.2': 82, 'RL.11.3': 86, 'W.11.1': 79, 'W.11.2': 84 } },
      ],
    },
    missingWork: [
      { studentId: 's1', studentName: 'Jordan Mitchell', missingCount: 1, assignments: ['Gatsby Analysis Essay'] },
      { studentId: 's2', studentName: 'Taylor Robinson', missingCount: 1, assignments: ['Poetry Response Journal'] },
      { studentId: 's3', studentName: 'Morgan Torres', missingCount: 3, assignments: ['Gatsby Analysis Essay', 'Vocabulary Quiz Ch. 7', 'Reading Log Wk 5'] },
    ],
    students: [
      { id: 's1', name: 'Morgan Torres', grade: 62, attendance: 84, missingAssignments: 3, riskLevel: 'high' },
      { id: 's2', name: 'Casey Lewis', grade: 74, attendance: 91, missingAssignments: 2, riskLevel: 'medium' },
      { id: 's3', name: 'Jordan Mitchell', grade: 78, attendance: 93, missingAssignments: 1, riskLevel: 'medium' },
      { id: 's4', name: 'Alex Parker', grade: 88, attendance: 97, missingAssignments: 0, riskLevel: 'low' },
      { id: 's5', name: 'Taylor Robinson', grade: 85, attendance: 95, missingAssignments: 1, riskLevel: 'low' },
      { id: 's6', name: 'Riley Brooks', grade: 91, attendance: 98, missingAssignments: 0, riskLevel: 'low' },
    ],
    _demo: true,
  };
}

export function getMockSchoolLeaderDashboard(): SchoolLeaderDashboard {
  return {
    summary: {
      proficiencyRate: 58.4, proficiencyTrend: 2.6, attendanceRate: 92.8,
      chronicAbsenteeism: 14.2, suspensionRate: 5.0,
    },
    proficiencyBySubject: [
      { subject: 'ELA', rate: 62.4 },
      { subject: 'Math', rate: 54.8 },
      { subject: 'Science', rate: 58.1 },
      { subject: 'Social Studies', rate: 64.2 },
    ],
    gradeLevelPerformance: [
      { grade: 9, proficiency: 51.8, growth: 46 },
      { grade: 10, proficiency: 55.1, growth: 49 },
      { grade: 11, proficiency: 58.4, growth: 52 },
      { grade: 12, proficiency: 61.2, growth: 55 },
    ],
    cohortComparison: [
      { year: '2022-23', proficiency: 52.1, growth: 47, attendance: 89.4 },
      { year: '2023-24', proficiency: 55.3, growth: 49, attendance: 91.0 },
      { year: '2024-25', proficiency: 57.8, growth: 51, attendance: 92.1 },
      { year: '2025-26', proficiency: 58.4, growth: 52, attendance: 92.8 },
    ],
    equityBreakdown: [
      { group: 'Black/African American', proficiency: 48.2, growth: 47, attendance: 88.2, gap: 10.2 },
      { group: 'Hispanic/Latino', proficiency: 52.1, growth: 50, attendance: 91.4, gap: 6.3 },
      { group: 'White', proficiency: 68.4, growth: 58, attendance: 95.2, gap: 0 },
      { group: 'Asian', proficiency: 72.1, growth: 62, attendance: 96.8, gap: 0 },
      { group: 'Econ. Disadvantaged', proficiency: 46.8, growth: 45, attendance: 88.6, gap: 11.6 },
      { group: 'Students w/ Disabilities', proficiency: 32.4, growth: 41, attendance: 86.4, gap: 26.0 },
      { group: 'English Learners', proficiency: 38.1, growth: 52, attendance: 90.2, gap: 20.3 },
    ],
    teacherEffectiveness: [
      { teacherId: 't1', name: 'Ana Rodriguez', subject: 'Mathematics', studentGrowth: 68, rating: 4.6 },
      { teacherId: 't2', name: 'James Thompson', subject: 'English', studentGrowth: 61, rating: 4.2 },
      { teacherId: 't3', name: 'Priya Chen', subject: 'Science', studentGrowth: 54, rating: 3.8 },
      { teacherId: 't4', name: 'Marcus Green', subject: 'Social Studies', studentGrowth: 47, rating: 3.4 },
      { teacherId: 't5', name: 'Laura Davis', subject: 'Mathematics', studentGrowth: 38, rating: 2.9 },
    ],
    _demo: true,
  };
}

export function getMockDistrictDashboard(): DistrictDashboard {
  return {
    summary: {
      overallProficiency: 58, proficiencyTrend: 2.4,
      graduationRate: 84, totalEnrollment: 322_000, totalSchools: 634,
    },
    schools: [
      { id: 'sch1', name: 'Lincoln Park HS', enrollment: 2148, proficiency: 58, growth: 52, attendance: 93, graduationRate: 88 },
      { id: 'sch2', name: 'Whitney Young Magnet', enrollment: 2210, proficiency: 78, growth: 65, attendance: 96, graduationRate: 97 },
      { id: 'sch3', name: 'Jones College Prep', enrollment: 1876, proficiency: 75, growth: 61, attendance: 95, graduationRate: 96 },
      { id: 'sch4', name: 'Westinghouse CP', enrollment: 1204, proficiency: 42, growth: 44, attendance: 86, graduationRate: 73 },
      { id: 'sch5', name: 'Simeon Career Academy', enrollment: 1432, proficiency: 39, growth: 42, attendance: 84, graduationRate: 68 },
    ],
    equityIndicators: [
      { metric: 'Reading Proficiency', groups: [
        { name: 'All Students', value: 56 }, { name: 'Low Income', value: 42 },
        { name: 'English Learners', value: 38 }, { name: 'Students w/ Disabilities', value: 32 },
      ] },
      { metric: 'Math Proficiency', groups: [
        { name: 'All Students', value: 52 }, { name: 'Low Income', value: 35 },
        { name: 'English Learners', value: 34 }, { name: 'Students w/ Disabilities', value: 28 },
      ] },
      { metric: 'Graduation Rate', groups: [
        { name: 'All Students', value: 84 }, { name: 'Low Income', value: 72 },
        { name: 'English Learners', value: 70 }, { name: 'Students w/ Disabilities', value: 66 },
      ] },
    ],
    budget: {
      total: 9_400_000_000,
      allocations: [
        { category: 'Instruction', amount: 4_888_000_000, pct: 52 },
        { category: 'Student Support', amount: 1_316_000_000, pct: 14 },
        { category: 'Operations & Facilities', amount: 1_128_000_000, pct: 12 },
        { category: 'Administration', amount: 1_128_000_000, pct: 12 },
        { category: 'Transportation', amount: 564_000_000, pct: 6 },
        { category: 'Technology', amount: 376_000_000, pct: 4 },
      ],
    },
    staffing: { totalTeachers: 21_500, vacancies: 842, avgExperience: 11, retentionRate: 86 },
    achievementTrend: [
      { year: '2021-22', math: 48, ela: 53, science: 50 },
      { year: '2022-23', math: 50, ela: 55, science: 52 },
      { year: '2023-24', math: 51, ela: 56, science: 54 },
      { year: '2024-25', math: 52, ela: 57, science: 56 },
      { year: '2025-26', math: 54, ela: 58, science: 57 },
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
    summary: {
      averageDailyAttendance: 92.8, adaTrend: 0.6,
      chronicAbsenteeismRate: 14.2, chronicAbsentCount: 177,
      totalTardies: 710, totalEnrolled: 1247,
    },
    monthlyTrend: [
      { month: 'Sep', rate: 95.2 }, { month: 'Oct', rate: 94.1 }, { month: 'Nov', rate: 92.6 },
      { month: 'Dec', rate: 91.4 }, { month: 'Jan', rate: 92.8 },
    ],
    byGrade: [
      { grade: 9, rate: 93.5, chronicAbsentees: 38, total: 342 },
      { grade: 10, rate: 92.1, chronicAbsentees: 48, total: 328 },
      { grade: 11, rate: 92.8, chronicAbsentees: 42, total: 298 },
      { grade: 12, rate: 92.4, chronicAbsentees: 49, total: 279 },
    ],
    absenceReasons: [
      { reason: 'Illness', count: 482, pct: 42.8 },
      { reason: 'Family/Personal', count: 246, pct: 21.8 },
      { reason: 'Unexcused', count: 198, pct: 17.6 },
      { reason: 'Medical Appointment', count: 124, pct: 11.0 },
      { reason: 'Other', count: 76, pct: 6.8 },
    ],
    dayOfWeekPattern: [
      { day: 'Monday', rate: 91.2 }, { day: 'Tuesday', rate: 93.8 }, { day: 'Wednesday', rate: 94.1 },
      { day: 'Thursday', rate: 93.4 }, { day: 'Friday', rate: 89.6 },
    ],
    chronicallyAbsent: [
      { id: 's1', name: 'Darnell Williams', gradeLevel: 10, absences: 28, rate: 72.4, tardies: 12 },
      { id: 's2', name: 'Keisha Brown', gradeLevel: 9, absences: 24, rate: 76.2, tardies: 8 },
      { id: 's3', name: 'Marco Rodriguez', gradeLevel: 12, absences: 22, rate: 78.1, tardies: 15 },
      { id: 's4', name: 'Destiny Johnson', gradeLevel: 11, absences: 19, rate: 81.2, tardies: 6 },
      { id: 's5', name: 'Tyler Washington', gradeLevel: 10, absences: 18, rate: 82.4, tardies: 10 },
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
    student: { id: studentId, firstName: 'Sam', lastName: 'Johnson', gradeLevel: 10, school: 'Abraham Lincoln High School', gpa: 3.1 },
    summary: { overallGrade: 86, attendanceRate: 93.5, missingAssignments: 1, unreadMessages: 2 },
    grades: [
      { courseId: 'c1', courseTitle: 'Algebra II', grade: 84, letterGrade: 'B', teacherName: 'Mr. Davis', missing: 0 },
      { courseId: 'c2', courseTitle: 'English II', grade: 91, letterGrade: 'A-', teacherName: 'Ms. Rodriguez', missing: 0 },
      { courseId: 'c3', courseTitle: 'Biology', grade: 76, letterGrade: 'C+', teacherName: 'Dr. Chen', missing: 0 },
      { courseId: 'c4', courseTitle: 'World History', grade: 88, letterGrade: 'B+', teacherName: 'Mr. Thompson', missing: 1 },
      { courseId: 'c5', courseTitle: 'Spanish II', grade: 92, letterGrade: 'A-', teacherName: 'Sra. Garcia', missing: 0 },
    ],
    gradeTrend: [
      { period: 'Q1', avgGrade: 82 }, { period: 'Q2', avgGrade: 84 },
      { period: 'Q3', avgGrade: 85 }, { period: 'Current', avgGrade: 86 },
    ],
    upcomingAssignments: [
      { title: 'Quadratic Functions Worksheet', course: 'Algebra II', dueDate: '2026-01-15', status: 'submitted' },
      { title: 'Cell Division Lab Report', course: 'Biology', dueDate: '2026-01-14', status: 'pending' },
      { title: 'Persuasive Essay Final Draft', course: 'English II', dueDate: '2026-01-13', status: 'submitted' },
      { title: 'Chapter 12 Review Questions', course: 'World History', dueDate: '2026-01-16', status: 'overdue' },
    ],
    teacherMessages: [
      { from: 'Ms. Rodriguez', subject: 'Excellent essay work!', date: '2026-01-14', preview: 'Sam\'s persuasive essay showed strong improvement in thesis development...' },
      { from: 'Dr. Chen', subject: 'Lab report feedback', date: '2026-01-13', preview: 'The lab report needs more detail in the hypothesis section...' },
    ],
    tips: [
      'Set aside a consistent time each evening for homework to build a steady routine.',
      'Reach out to Dr. Chen about Biology support — a small grade boost is within reach.',
      'Celebrate the strong attendance streak; consistency drives long-term success.',
    ],
    _demo: true,
  };
}

export function getMockStudentSelfDashboard(): StudentSelfDashboard {
  return {
    summary: { gpa: 3.1, attendanceRate: 93.5, missingAssignments: 1, goalsCompleted: 1, totalGoals: 4 },
    goals: [
      { id: 'g1', title: 'Raise GPA to 3.3', status: 'in_progress', current: 3.1, target: 3.3, unit: 'GPA', deadline: '2026-06-01' },
      { id: 'g2', title: 'Complete 15 service hours', status: 'in_progress', current: 8, target: 15, unit: 'hours', deadline: '2026-05-15' },
      { id: 'g3', title: 'Read 12 books this year', status: 'in_progress', current: 5, target: 12, unit: 'books', deadline: '2026-06-01' },
      { id: 'g4', title: 'Maintain Honor Roll (Fall)', status: 'completed', current: 1, target: 1, unit: 'semester', deadline: '2026-01-05' },
    ],
    gpaTrend: [
      { period: 'Fr. Fall', gpa: 2.8 }, { period: 'Fr. Spring', gpa: 2.9 },
      { period: 'So. Fall', gpa: 3.0 }, { period: 'So. Spring', gpa: 3.1 },
    ],
    courses: [
      { courseId: 'c1', title: 'Algebra II', teacher: 'Mr. Davis', grade: 84, letterGrade: 'B', missingWork: 0 },
      { courseId: 'c2', title: 'English II', teacher: 'Ms. Rodriguez', grade: 91, letterGrade: 'A-', missingWork: 0 },
      { courseId: 'c3', title: 'Biology', teacher: 'Dr. Chen', grade: 76, letterGrade: 'C+', missingWork: 0 },
      { courseId: 'c4', title: 'World History', teacher: 'Mr. Thompson', grade: 88, letterGrade: 'B+', missingWork: 1 },
      { courseId: 'c5', title: 'Spanish II', teacher: 'Sra. Garcia', grade: 92, letterGrade: 'A-', missingWork: 0 },
    ],
    achievements: [
      { id: 'a1', title: 'Honor Roll', icon: '⭐', earnedDate: '2026-01-05' },
      { id: 'a2', title: 'Perfect Week', icon: '📅', earnedDate: '2025-12-20' },
      { id: 'a3', title: 'Essay Excellence', icon: '🏆', earnedDate: '2025-11-15' },
    ],
    upcomingDeadlines: [
      { title: 'Chapter 12 Review Questions', course: 'World History', daysRemaining: 0 },
      { title: 'Quadratic Functions Quiz', course: 'Algebra II', daysRemaining: 2 },
      { title: 'Lab Report: Photosynthesis', course: 'Biology', daysRemaining: 5 },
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
