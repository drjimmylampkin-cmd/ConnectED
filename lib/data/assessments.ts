/**
 * In-memory assessment store — assignments, submissions, and grades.
 * Mirrors seed data; swap with Prisma calls after db:migrate.
 */

export type AssignmentType = 'HOMEWORK' | 'QUIZ' | 'TEST' | 'PROJECT' | 'LAB' | 'DISCUSSION' | 'ESSAY' | 'EXTRA_CREDIT';
export type SubmissionStatus = 'DRAFT' | 'SUBMITTED' | 'LATE' | 'GRADED' | 'RETURNED' | 'EXCUSED';

export interface Assignment {
  id: string;
  courseId: string;
  rubricId: string | null;
  title: string;
  description: string | null;
  type: AssignmentType;
  category: string;
  pointsPossible: number;
  weight: number;
  dueAt: string | null;
  availableFrom: string | null;
  lockAt: string | null;
  allowLateSubmit: boolean;
  latePenaltyPct: number;
  submissionType: string;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  status: SubmissionStatus;
  body: string | null;
  submittedAt: string | null;
  gradedAt: string | null;
  gradedBy: string | null;
  score: number | null;
  feedback: string | null;
  isLate: boolean;
  attemptNumber: number;
  createdAt: string;
  updatedAt: string;
  // Joined
  student?: { id: string; firstName: string; lastName: string; email: string };
  assignment?: Pick<Assignment, 'id' | 'title' | 'pointsPossible' | 'type' | 'dueAt'>;
}

// ─── seed data ────────────────────────────────────────────────────────────────

const now    = new Date();
const inDays = (d: number) => new Date(now.getTime() + d * 86_400_000).toISOString();
const agoDays = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();

export const ASSIGNMENTS: Assignment[] = [
  {
    id: '00000000-0000-0000-0000-000000000061',
    courseId: '00000000-0000-0000-0000-000000000031',
    rubricId: null,
    title: 'Problem Set 3: Factoring Quadratics',
    description: 'Complete all 15 problems. Show your work for full credit.',
    type: 'HOMEWORK', category: 'homework',
    pointsPossible: 100, weight: 1.0,
    dueAt: inDays(7), availableFrom: agoDays(3), lockAt: inDays(8),
    allowLateSubmit: true, latePenaltyPct: 10,
    submissionType: 'online_text',
    isPublished: true,
    createdAt: agoDays(5), updatedAt: agoDays(5),
  },
  {
    id: '00000000-0000-0000-0000-000000000062',
    courseId: '00000000-0000-0000-0000-000000000031',
    rubricId: null,
    title: 'Unit 1 Quiz: Quadratic Functions',
    description: 'Timed quiz — 30 minutes, 20 questions.',
    type: 'QUIZ', category: 'quiz',
    pointsPossible: 50, weight: 1.5,
    dueAt: inDays(2), availableFrom: now.toISOString(), lockAt: inDays(2),
    allowLateSubmit: false, latePenaltyPct: 0,
    submissionType: 'online_quiz',
    isPublished: true,
    createdAt: agoDays(2), updatedAt: agoDays(2),
  },
  {
    id: '00000000-0000-0000-0000-000000000063',
    courseId: '00000000-0000-0000-0000-000000000032',
    rubricId: null,
    title: 'Rhetorical Analysis Essay — "Letter from Birmingham Jail"',
    description: 'Write a 800–1000 word rhetorical analysis identifying MLK\'s persuasive strategies.',
    type: 'ESSAY', category: 'major',
    pointsPossible: 100, weight: 2.0,
    dueAt: inDays(10), availableFrom: agoDays(1), lockAt: inDays(11),
    allowLateSubmit: true, latePenaltyPct: 5,
    submissionType: 'online_text',
    isPublished: true,
    createdAt: agoDays(1), updatedAt: agoDays(1),
  },
  {
    id: '00000000-0000-0000-0000-000000000064',
    courseId: '00000000-0000-0000-0000-000000000033',
    rubricId: null,
    title: 'Lab Report: Osmosis in Plant Cells',
    description: 'Write up your lab observations and conclusions in the standard CPS lab format.',
    type: 'LAB', category: 'lab',
    pointsPossible: 80, weight: 1.0,
    dueAt: agoDays(3), availableFrom: agoDays(14), lockAt: agoDays(2),
    allowLateSubmit: false, latePenaltyPct: 0,
    submissionType: 'file_upload',
    isPublished: true,
    createdAt: agoDays(14), updatedAt: agoDays(14),
  },
];

export const SUBMISSIONS: Submission[] = [
  {
    id: crypto.randomUUID(),
    assignmentId: '00000000-0000-0000-0000-000000000064',
    studentId:    '00000000-0000-0000-0000-000000000001',
    status:       'GRADED',
    body:         null,
    submittedAt:  agoDays(4),
    gradedAt:     agoDays(2),
    gradedBy:     '00000000-0000-0000-0000-000000000002',
    score:        72,
    feedback:     'Good observations but the conclusion needs more quantitative analysis.',
    isLate:       false,
    attemptNumber: 1,
    createdAt:    agoDays(4), updatedAt: agoDays(2),
    student:      { id: '00000000-0000-0000-0000-000000000001', firstName: 'Jordan', lastName: 'Williams', email: 'student@cps.edu' },
  },
  {
    id: crypto.randomUUID(),
    assignmentId: '00000000-0000-0000-0000-000000000064',
    studentId:    '00000000-0000-0000-0000-000000000005',
    status:       'GRADED',
    body:         null,
    submittedAt:  agoDays(3),
    gradedAt:     agoDays(1),
    gradedBy:     '00000000-0000-0000-0000-000000000002',
    score:        68,
    feedback:     'Incomplete results table. Please review lab manual section 3.',
    isLate:       false,
    attemptNumber: 1,
    createdAt:    agoDays(3), updatedAt: agoDays(1),
    student:      { id: '00000000-0000-0000-0000-000000000005', firstName: 'Amara', lastName: 'Johnson', email: 'student2@cps.edu' },
  },
];

// ─── helpers ─────────────────────────────────────────────────────────────────

export function getAssignmentsByCourse(courseId: string): Assignment[] {
  return ASSIGNMENTS.filter(a => a.courseId === courseId && a.isPublished)
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''));
}

export function getAssignmentsByStudent(studentId: string, courseIds: string[]): Assignment[] {
  return ASSIGNMENTS.filter(a => courseIds.includes(a.courseId) && a.isPublished)
    .sort((a, b) => (a.dueAt ?? '').localeCompare(b.dueAt ?? ''));
}

// Demo student roster for join — matches admin/users seed
const DEMO_STUDENT_ROSTER: Record<string, { id: string; firstName: string; lastName: string; email: string }> = {
  '00000000-0000-0000-0000-000000000001': { id: '00000000-0000-0000-0000-000000000001', firstName: 'Jordan',  lastName: 'Williams', email: 'student@cps.edu'  },
  '00000000-0000-0000-0000-000000000005': { id: '00000000-0000-0000-0000-000000000005', firstName: 'Amara',   lastName: 'Johnson',  email: 'student2@cps.edu' },
};

export function getSubmissionsByAssignment(assignmentId: string): Submission[] {
  return SUBMISSIONS.filter(s => s.assignmentId === assignmentId).map(s => ({
    ...s,
    student: s.student ?? DEMO_STUDENT_ROSTER[s.studentId],
  }));
}

export function getSubmissionsByStudent(studentId: string): Submission[] {
  return SUBMISSIONS.filter(s => s.studentId === studentId).map(s => ({
    ...s,
    assignment: ASSIGNMENTS.find(a => a.id === s.assignmentId) as Assignment,
  }));
}

export function computeGrade(submissions: Submission[], assignments: Assignment[]): {
  numeric: number; letter: string; byCategory: Record<string, { earned: number; possible: number }>;
} {
  const byCategory: Record<string, { earned: number; possible: number }> = {};
  let totalWeightedPct = 0;
  let totalWeight      = 0;

  for (const sub of submissions) {
    if (sub.status !== 'GRADED' || sub.score === null) continue;
    const assignment = assignments.find(a => a.id === sub.assignmentId);
    if (!assignment) continue;

    const cat = assignment.category;
    if (!byCategory[cat]) byCategory[cat] = { earned: 0, possible: 0 };
    byCategory[cat].earned   += sub.score;
    byCategory[cat].possible += assignment.pointsPossible;

    totalWeightedPct += (sub.score / assignment.pointsPossible) * 100 * assignment.weight;
    totalWeight      += assignment.weight;
  }

  const numeric = totalWeight > 0 ? totalWeightedPct / totalWeight : 0;

  const letter =
    numeric >= 97 ? 'A+' : numeric >= 93 ? 'A' : numeric >= 90 ? 'A-' :
    numeric >= 87 ? 'B+' : numeric >= 83 ? 'B' : numeric >= 80 ? 'B-' :
    numeric >= 77 ? 'C+' : numeric >= 73 ? 'C' : numeric >= 70 ? 'C-' :
    numeric >= 60 ? 'D'  : 'F';

  return { numeric: Math.round(numeric * 10) / 10, letter, byCategory };
}
