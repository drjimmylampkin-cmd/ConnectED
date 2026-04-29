/**
 * In-memory course store — mirrors the seed data.
 * Replaces Prisma calls until DATABASE_URL is provisioned.
 * Every function signature matches what a real DB query would return,
 * so swapping to Prisma is a drop-in: just uncomment the db calls.
 */

export interface Course {
  id: string;
  schoolId: string;
  termId: string;
  departmentId: string | null;
  code: string;
  title: string;
  description: string | null;
  subject: string;
  gradeLevel: number | null;
  credits: number;
  maxEnrollment: number;
  room: string | null;
  schedule: { day: string; startTime: string; endTime: string }[];
  isPublished: boolean;
  isArchived: boolean;
  coverImageUrl: string | null;
  syllabus: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CourseUnit {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  position: number;
  isPublished: boolean;
  unlockAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContentItem {
  id: string;
  unitId: string;
  type: 'PAGE' | 'VIDEO' | 'AUDIO' | 'FILE' | 'LINK' | 'SCORM' | 'H5P' | 'QUIZ_EMBED';
  title: string;
  body: string | null;
  url: string | null;
  fileMimeType: string | null;
  duration: number | null;
  position: number;
  isPublished: boolean;
  isRequired: boolean;
  createdAt: string;
  updatedAt: string;
}

// ─── seed data ────────────────────────────────────────────────────────────────

export const COURSES: Course[] = [
  {
    id: '00000000-0000-0000-0000-000000000031',
    schoolId:     '00000000-0000-0000-0000-000000000099',
    termId:       '00000000-0000-0000-0000-000000000088',
    departmentId: '00000000-0000-0000-0000-000000000010',
    code: 'MATH-302', title: 'Algebra II Honors',
    description: 'An honors-level exploration of polynomial, rational, exponential, and logarithmic functions. Strong emphasis on problem-solving and proof-writing.',
    subject: 'Mathematics', gradeLevel: 11, credits: 1.0, maxEnrollment: 28,
    room: '204',
    schedule: [
      { day: 'Monday',    startTime: '09:00', endTime: '09:50' },
      { day: 'Wednesday', startTime: '09:00', endTime: '09:50' },
      { day: 'Friday',    startTime: '09:00', endTime: '09:50' },
    ],
    isPublished: true, isArchived: false, coverImageUrl: null, syllabus: null,
    createdAt: '2025-08-01T00:00:00.000Z', updatedAt: '2025-08-01T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000032',
    schoolId:     '00000000-0000-0000-0000-000000000099',
    termId:       '00000000-0000-0000-0000-000000000088',
    departmentId: '00000000-0000-0000-0000-000000000011',
    code: 'ELA-401', title: 'AP English Language & Composition',
    description: 'Develops skills in analytical reading, persuasive writing, and rhetorical analysis. Prepares students for the AP Language exam.',
    subject: 'English', gradeLevel: 11, credits: 1.0, maxEnrollment: 25,
    room: '112',
    schedule: [
      { day: 'Tuesday',  startTime: '10:00', endTime: '10:50' },
      { day: 'Thursday', startTime: '10:00', endTime: '10:50' },
    ],
    isPublished: true, isArchived: false, coverImageUrl: null, syllabus: null,
    createdAt: '2025-08-01T00:00:00.000Z', updatedAt: '2025-08-01T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000033',
    schoolId:     '00000000-0000-0000-0000-000000000099',
    termId:       '00000000-0000-0000-0000-000000000088',
    departmentId: '00000000-0000-0000-0000-000000000012',
    code: 'SCI-210', title: 'AP Biology',
    description: 'College-level biology covering molecular genetics, evolution, ecology, and physiology. Includes weekly lab sessions.',
    subject: 'Science', gradeLevel: 11, credits: 1.0, maxEnrollment: 24,
    room: '307',
    schedule: [
      { day: 'Monday',    startTime: '11:00', endTime: '11:50' },
      { day: 'Wednesday', startTime: '11:00', endTime: '11:50' },
      { day: 'Friday',    startTime: '11:00', endTime: '11:50' },
    ],
    isPublished: true, isArchived: false, coverImageUrl: null, syllabus: null,
    createdAt: '2025-08-01T00:00:00.000Z', updatedAt: '2025-08-01T00:00:00.000Z',
  },
];

export const COURSE_UNITS: CourseUnit[] = [
  {
    id: '00000000-0000-0000-0000-000000000041',
    courseId: '00000000-0000-0000-0000-000000000031',
    title: 'Unit 1: Quadratic Functions', description: 'Factoring, vertex form, discriminant, and applications.',
    position: 0, isPublished: true, unlockAt: null,
    createdAt: '2025-08-10T00:00:00.000Z', updatedAt: '2025-08-10T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000042',
    courseId: '00000000-0000-0000-0000-000000000031',
    title: 'Unit 2: Polynomial Functions', description: 'Degree, end behaviour, roots, and the Remainder Theorem.',
    position: 1, isPublished: true, unlockAt: null,
    createdAt: '2025-08-17T00:00:00.000Z', updatedAt: '2025-08-17T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000043',
    courseId: '00000000-0000-0000-0000-000000000032',
    title: 'Unit 1: Rhetorical Analysis', description: 'SOAPS, rhetorical triangle, ethos/pathos/logos.',
    position: 0, isPublished: true, unlockAt: null,
    createdAt: '2025-08-10T00:00:00.000Z', updatedAt: '2025-08-10T00:00:00.000Z',
  },
];

export const CONTENT_ITEMS: ContentItem[] = [
  {
    id: '00000000-0000-0000-0000-000000000051',
    unitId: '00000000-0000-0000-0000-000000000041',
    type: 'PAGE', title: 'Introduction to Quadratic Equations',
    body: `<h2>What is a Quadratic Equation?</h2>
<p>A <strong>quadratic equation</strong> is a polynomial equation of degree 2, written in the standard form:</p>
<p class="math-block">ax² + bx + c = 0</p>
<p>where <em>a</em> ≠ 0. The solutions (roots) can be found by:</p>
<ul>
  <li><strong>Factoring</strong> — when the quadratic factors cleanly over integers</li>
  <li><strong>Completing the square</strong> — derives vertex form and the quadratic formula</li>
  <li><strong>Quadratic formula</strong>: x = (−b ± √(b²−4ac)) / 2a</li>
</ul>
<h3>The Discriminant</h3>
<p>The expression <em>b²−4ac</em> is called the <strong>discriminant</strong> (Δ):</p>
<ul>
  <li>Δ &gt; 0 → two distinct real roots</li>
  <li>Δ = 0 → one repeated real root</li>
  <li>Δ &lt; 0 → no real roots (two complex conjugate roots)</li>
</ul>`,
    url: null, fileMimeType: null, duration: null,
    position: 0, isPublished: true, isRequired: true,
    createdAt: '2025-08-10T00:00:00.000Z', updatedAt: '2025-08-10T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000052',
    unitId: '00000000-0000-0000-0000-000000000041',
    type: 'VIDEO', title: 'Factoring Quadratics — Worked Examples',
    body: null, url: 'https://www.youtube.com/watch?v=ZcONcJtljEc',
    fileMimeType: null, duration: 840,
    position: 1, isPublished: true, isRequired: true,
    createdAt: '2025-08-10T00:00:00.000Z', updatedAt: '2025-08-10T00:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000053',
    unitId: '00000000-0000-0000-0000-000000000041',
    type: 'FILE', title: 'Practice Problem Set 1 (PDF)',
    body: null, url: '/files/quadratics-practice-1.pdf',
    fileMimeType: 'application/pdf', duration: null,
    position: 2, isPublished: true, isRequired: false,
    createdAt: '2025-08-12T00:00:00.000Z', updatedAt: '2025-08-12T00:00:00.000Z',
  },
];

// ─── query helpers ────────────────────────────────────────────────────────────

export function getCourseById(id: string): Course | undefined {
  return COURSES.find(c => c.id === id);
}

export function getCoursesBySchool(schoolId: string): Course[] {
  return COURSES.filter(c => c.schoolId === schoolId && !c.isArchived);
}

export function getCoursesByStudent(studentId: string): Course[] {
  // For the mock: student 001 and 002 are enrolled in all courses
  const enrolled = [
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000005',
  ];
  return enrolled.includes(studentId) ? COURSES.filter(c => c.isPublished) : [];
}

export function getCoursesByTeacher(teacherId: string): Course[] {
  const map: Record<string, string[]> = {
    '00000000-0000-0000-0000-000000000002': [
      '00000000-0000-0000-0000-000000000031',
      '00000000-0000-0000-0000-000000000033',
    ],
    '00000000-0000-0000-0000-000000000006': [
      '00000000-0000-0000-0000-000000000032',
    ],
  };
  const ids = map[teacherId] ?? [];
  return COURSES.filter(c => ids.includes(c.id));
}

export function getUnitsByCourse(courseId: string): CourseUnit[] {
  return COURSE_UNITS.filter(u => u.courseId === courseId).sort((a, b) => a.position - b.position);
}

export function getContentByUnit(unitId: string): ContentItem[] {
  return CONTENT_ITEMS.filter(c => c.unitId === unitId).sort((a, b) => a.position - b.position);
}
