// L5: @faker-js/faker is a devDependency — only safe to import in dev/test/storybook.
// Pages that use this module (teacher, parent) must not be rendered server-side in production.
// In production builds, Next.js bundles this client-side, so it works as long as faker
// is present at build time (npm ci without --omit=dev). Move faker to dependencies if
// production SSR of these pages is ever required.
import { faker } from '@faker-js/faker';

faker.seed(42);

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  grade: string;
  school: string;
  avatar: string;
  gpa: number;
}

export interface Teacher {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  school: string;
  avatar: string;
}

export interface Course {
  id: string;
  title: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  grade: string;
  enrolledCount: number;
  color: string;
  description: string;
  progress: number;
  nextClass: string;
  period: number;
}

export interface Assignment {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  dueDate: string;
  status: 'submitted' | 'pending' | 'graded' | 'missing';
  grade?: number;
  maxGrade: number;
  description: string;
  type: 'homework' | 'quiz' | 'test' | 'project';
  turnitinScore?: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  date: string;
  type: 'school' | 'course' | 'district';
  courseId?: string;
  courseName?: string;
}

export interface TodoItem {
  id: string;
  text: string;
  completed: boolean;
  dueDate?: string;
  courseId?: string;
  courseName?: string;
  priority: 'low' | 'medium' | 'high';
}

export interface LiveSession {
  id: string;
  title: string;
  courseId: string;
  courseName: string;
  teacherName: string;
  startTime: string;
  duration: number;
  platform: 'teams' | 'zoom';
  meetingUrl: string;
  status: 'scheduled' | 'active' | 'ended';
  participants: number;
  hasCaption: boolean;
  hasTranscript: boolean;
  hasRecording: boolean;
}

export interface DrillQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'hard';
  subject: string;
  topic: string;
}

export interface StudyPlanItem {
  id: string;
  subject: string;
  topic: string;
  estimatedMinutes: number;
  priority: 'low' | 'medium' | 'high';
  mastery: number;
  recommended: boolean;
  resources: string[];
}

export interface MessageThread {
  id: string;
  participants: string[];
  subject: string;
  messages: ThreadMessage[];
}

export interface ThreadMessage {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  translatedContent?: string;
  originalLocale: string;
  timestamp: string;
}

const COURSE_COLORS = ['#003087', '#C8102E', '#1a7a4a', '#F5A800', '#7c3aed', '#0891b2', '#dc2626', '#059669'];
const SUBJECTS = ['Mathematics', 'English', 'Science', 'Social Studies', 'Spanish', 'Art', 'Music', 'PE'];
const PERIODS = [1, 2, 3, 4, 5, 6, 7, 8];

const COURSE_TITLES: Record<string, string[]> = {
  Mathematics:    ['Mathematics Honors', 'Algebra II', 'Pre-Calculus', 'AP Calculus AB', 'Statistics'],
  English:        ['English AP', 'British Literature', 'Creative Writing', 'AP Language & Composition', 'World Literature'],
  Science:        ['Science AP', 'Biology Honors', 'AP Chemistry', 'Environmental Science', 'Physics'],
  'Social Studies': ['Social Studies II', 'AP US History', 'World Geography', 'AP Government', 'Economics'],
  Spanish:        ['Spanish AP', 'Spanish III', 'Spanish IV', 'Spanish Literature', 'Spanish Conversation'],
  Art:            ['Visual Arts', 'AP Studio Art', 'Digital Design', 'Ceramics', 'Art History'],
  Music:          ['Music AP', 'Concert Band', 'Music Theory', 'Orchestra', 'Jazz Ensemble'],
  PE:             ['Physical Education', 'Health & Wellness', 'Sports Medicine', 'Fitness & Nutrition', 'Athletic Training'],
};

const ASSIGNMENT_TEMPLATES: Record<string, { type: Assignment['type']; titles: string[] }[]> = {
  Mathematics: [
    { type: 'homework', titles: ['Chapter 5 Problem Set', 'Quadratic Equations Practice', 'Graphing Functions Worksheet', 'Polynomial Division Exercises'] },
    { type: 'quiz',     titles: ['Factoring Techniques Quiz', 'Linear Equations Quiz', 'Slope-Intercept Form Quiz'] },
    { type: 'test',     titles: ['Unit 3 Exam: Quadratics', 'Midterm Exam', 'Functions & Graphs Exam'] },
    { type: 'project',  titles: ['Statistics Real-World Project', 'Math in Architecture Presentation'] },
  ],
  English: [
    { type: 'homework', titles: ['Great Gatsby Reading Response', 'Vocabulary Study Ch. 4–6', 'Grammar & Mechanics Worksheet'] },
    { type: 'quiz',     titles: ['Literary Devices Quiz', 'Vocabulary Quiz Week 8'] },
    { type: 'test',     titles: ['Midterm Essay Exam', 'Shakespearean Tragedy Analysis'] },
    { type: 'project',  titles: ['Persuasive Essay: Social Media & Youth', 'Poetry Anthology Project'] },
  ],
  Science: [
    { type: 'homework', titles: ['Cell Division Reading Notes', 'Photosynthesis Diagram Worksheet', 'Lab Report: Osmosis'] },
    { type: 'quiz',     titles: ['Meiosis vs. Mitosis Quiz', 'Periodic Table Elements Quiz'] },
    { type: 'test',     titles: ['Unit 4 Exam: Genetics', 'Chemistry Midterm'] },
    { type: 'project',  titles: ['Ecosystem Research Project', 'DNA Model Build'] },
  ],
  'Social Studies': [
    { type: 'homework', titles: ['WWI Primary Source Analysis', 'Map Activity: Cold War Europe', 'Constitution Amendment Notes'] },
    { type: 'quiz',     titles: ['Causes of WWI Quiz', 'Civil Rights Movement Quiz'] },
    { type: 'test',     titles: ['Unit 5 Exam: The New Deal', 'AP Practice Exam'] },
    { type: 'project',  titles: ['Historical Figure Biography Report', 'Current Events Debate'] },
  ],
  Spanish: [
    { type: 'homework', titles: ['Preterite Tense Conjugation Drill', 'Vocabulary List Ch. 8', 'Reading Comprehension: El viaje'] },
    { type: 'quiz',     titles: ['Ser vs. Estar Quiz', 'Preterite vs. Imperfect Quiz'] },
    { type: 'test',     titles: ['Oral Exam: Conversational Spanish', 'Grammar & Composition Test'] },
    { type: 'project',  titles: ['Cultural Presentation: México', 'Short Story in Spanish'] },
  ],
};

const ANNOUNCEMENT_DATA: Array<{ type: Announcement['type']; title: string; body: string }> = [
  { type: 'district', title: 'Spring Standardized Testing Schedule Released', body: 'CPS has released the schedule for spring NWEA MAP and PSAT assessments. Please review the calendar on the district website and ensure students are prepared. Testing will run April 22–May 3.' },
  { type: 'school',   title: 'AP Exam Registration Deadline: April 30', body: 'Students enrolled in AP courses must complete their College Board exam registration by April 30. Late registration incurs a $40 fee. Contact your counselor if you have questions about exam accommodations.' },
  { type: 'district', title: 'CPS Mental Health Awareness Week — May 5–9', body: 'Lincoln Park High School will participate in the district-wide Mental Health Awareness Week. Activities include guest speakers, mindfulness workshops, and access to counseling resources. More details coming soon.' },
  { type: 'school',   title: 'End-of-Year Field Trip Permission Forms Due', body: 'Permission forms for the end-of-year academic field trips are due by May 2. Forms are available in the main office and on the school portal. Students without signed forms will not be able to participate.' },
  { type: 'course',   title: 'Lab Safety Refresher Required Before Next Lab', body: 'All students must complete the online lab safety refresher module before participating in Thursday\'s dissection lab. Access the module through the Science AP course page. Completion is tracked automatically.' },
  { type: 'course',   title: 'Essay Revision Office Hours Added This Week', body: 'Extra office hours have been added Tuesday and Thursday 3–4 PM for students revising their persuasive essays. Bring a printed draft. Peer review partners are also encouraged to attend together.' },
  { type: 'school',   title: 'School Spirit Week: April 28 – May 2', body: 'Get ready for Lincoln Park Spirit Week! Each day has a theme — Monday is Decade Day, Tuesday is Twin Day, Wednesday is College Gear Day, Thursday is CPS Blue & Gold Day, and Friday is Class Color Day.' },
  { type: 'course',   title: 'Quadratic Equations Unit Review Session', body: 'A voluntary review session for the upcoming Unit 3 exam will be held this Friday at 3:30 PM in Room 214. Topics covered: factoring, the quadratic formula, completing the square, and discriminant analysis.' },
];

const TODO_TEMPLATES = [
  { text: 'Review Chapter 5 notes before Friday quiz', priority: 'high' as const },
  { text: 'Submit AP History primary source analysis', priority: 'high' as const },
  { text: 'Complete Spanish vocabulary flashcards (Ch. 8)', priority: 'medium' as const },
  { text: 'Draft introduction paragraph for persuasive essay', priority: 'medium' as const },
  { text: 'Watch Khan Academy video on quadratic formula', priority: 'medium' as const },
  { text: 'Print lab safety module completion certificate', priority: 'low' as const },
];

export function generateStudents(count: number): Student[] {
  faker.seed(42);
  return Array.from({ length: count }, (_, i) => ({
    id: `student-${i + 1}`,
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: faker.internet.email({ provider: 'students.cps.edu' }),
    grade: `${faker.number.int({ min: 9, max: 12 })}th`,
    school: 'Lincoln Park High School',
    avatar: faker.person.firstName().charAt(0) + faker.person.lastName().charAt(0),
    gpa: parseFloat(faker.number.float({ min: 2.0, max: 4.0, fractionDigits: 2 }).toFixed(2)),
  }));
}

export function generateTeachers(count: number): Teacher[] {
  faker.seed(100);
  return Array.from({ length: count }, (_, i) => ({
    id: `teacher-${i + 1}`,
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: faker.internet.email({ provider: 'cps.edu' }),
    subject: SUBJECTS[i % SUBJECTS.length],
    school: 'Lincoln Park High School',
    avatar: faker.person.firstName().charAt(0) + faker.person.lastName().charAt(0),
  }));
}

export function generateCourses(teachers: Teacher[]): Course[] {
  faker.seed(200);
  return teachers.map((t, i) => {
    const titles = COURSE_TITLES[t.subject] ?? [`${t.subject} I`];
    return {
      id: `course-${i + 1}`,
      title: titles[i % titles.length],
      subject: t.subject,
      teacherId: t.id,
      teacherName: `${t.firstName} ${t.lastName}`,
      grade: '10th',
      enrolledCount: faker.number.int({ min: 18, max: 35 }),
      color: COURSE_COLORS[i % COURSE_COLORS.length],
      description: `An in-depth exploration of ${t.subject} concepts aligned with CPS and Illinois state standards.`,
      progress: faker.number.int({ min: 30, max: 95 }),
      nextClass: faker.helpers.arrayElement(['Today, 9:00 AM', 'Today, 11:00 AM', 'Tomorrow, 10:00 AM', 'Wed, 1:00 PM']),
      period: PERIODS[i % PERIODS.length],
    };
  });
}

export function generateAssignments(courses: Course[], count: number): Assignment[] {
  faker.seed(300);
  return Array.from({ length: count }, (_, i) => {
    const course = faker.helpers.arrayElement(courses);
    const status = faker.helpers.arrayElement(['submitted', 'pending', 'graded', 'missing'] as const);
    const subject = course.subject;
    const templates = ASSIGNMENT_TEMPLATES[subject] ?? ASSIGNMENT_TEMPLATES['Mathematics'];
    const group = faker.helpers.arrayElement(templates);
    const title = faker.helpers.arrayElement(group.titles);
    const type = group.type;
    return {
      id: `assignment-${i + 1}`,
      title,
      courseId: course.id,
      courseName: course.title,
      dueDate: faker.date.between({ from: '2026-04-05', to: '2026-04-30' }).toISOString(),
      status,
      grade: status === 'graded' ? faker.number.int({ min: 60, max: 100 }) : undefined,
      maxGrade: type === 'test' ? 200 : 100,
      description: `Complete all required work for ${title}. Follow the rubric provided in class.`,
      type,
      turnitinScore: status === 'submitted' || status === 'graded' ? faker.number.int({ min: 0, max: 40 }) : undefined,
    };
  });
}

export function generateAnnouncements(courses: Course[]): Announcement[] {
  faker.seed(400);
  return ANNOUNCEMENT_DATA.map((a, i) => {
    const course = a.type === 'course' ? faker.helpers.arrayElement(courses) : undefined;
    return {
      id: `announcement-${i + 1}`,
      title: a.title,
      body: a.body,
      author: a.type === 'district' ? 'Chicago Public Schools' : a.type === 'school' ? 'Lincoln Park High School' : course?.teacherName || '',
      date: faker.date.between({ from: '2026-04-01T00:00:00Z', to: '2026-04-28T23:59:59Z' }).toISOString(),
      type: a.type,
      courseId: course?.id,
      courseName: course?.title,
    };
  });
}

export function generateTodoItems(courses: Course[]): TodoItem[] {
  faker.seed(500);
  return TODO_TEMPLATES.map((tmpl, i) => {
    const course = faker.helpers.arrayElement(courses);
    return {
      id: `todo-${i + 1}`,
      text: tmpl.text,
      completed: i >= 4,
      dueDate: faker.date.between({ from: '2026-04-28T00:00:00Z', to: '2026-05-10T00:00:00Z' }).toISOString(),
      courseId: course.id,
      courseName: course.title,
      priority: tmpl.priority,
    };
  });
}

export function generateLiveSessions(courses: Course[]): LiveSession[] {
  faker.seed(600);
  return Array.from({ length: 5 }, (_, i) => {
    const course = faker.helpers.arrayElement(courses);
    return {
      id: `session-${i + 1}`,
      title: `${course.title} - ${faker.helpers.arrayElement(['Lecture', 'Review', 'Office Hours', 'Lab', 'Discussion'])}`,
      courseId: course.id,
      courseName: course.title,
      teacherName: course.teacherName,
      startTime: faker.date.between({ from: '2026-04-28T08:00:00Z', to: '2026-05-02T16:00:00Z' }).toISOString(),
      duration: faker.helpers.arrayElement([30, 45, 60, 90]),
      platform: faker.helpers.arrayElement(['teams', 'zoom'] as const),
      meetingUrl: i === 0 ? 'https://teams.microsoft.com/meet/mock-123' : 'https://zoom.us/j/mock-456',
      status: i === 0 ? 'active' : i < 3 ? 'scheduled' : 'ended',
      participants: faker.number.int({ min: 5, max: 35 }),
      hasCaption: true,
      hasTranscript: i < 3,
      hasRecording: i > 2,
    };
  });
}

export function generateDrillQuestions(count: number): DrillQuestion[] {
  faker.seed(700);
  const subjects = ['Mathematics', 'English', 'Science'];
  return Array.from({ length: count }, (_, i) => {
    const subject = subjects[i % subjects.length];
    return {
      id: `drill-${i + 1}`,
      question: subject === 'Mathematics'
        ? `What is ${faker.number.int({ min: 2, max: 12 })} × ${faker.number.int({ min: 2, max: 12 })}?`
        : subject === 'Science'
        ? `Which ${faker.helpers.arrayElement(['element', 'compound', 'molecule'])} has the symbol ${faker.helpers.arrayElement(['H', 'O', 'Na', 'Fe', 'Ca'])}?`
        : `What is the ${faker.helpers.arrayElement(['synonym', 'antonym'])} of "${faker.word.adjective()}"?`,
      options: [faker.word.noun(), faker.word.noun(), faker.word.noun(), faker.word.noun()],
      correctIndex: faker.number.int({ min: 0, max: 3 }),
      explanation: faker.lorem.sentence(10),
      difficulty: faker.helpers.arrayElement(['easy', 'medium', 'hard'] as const),
      subject,
      topic: faker.lorem.words(2),
    };
  });
}

export function generateStudyPlan(): StudyPlanItem[] {
  faker.seed(800);
  return [
    { id: 'sp-1', subject: 'Mathematics', topic: 'Quadratic Equations', estimatedMinutes: 45, priority: 'high', mastery: 35, recommended: true, resources: ['Textbook Ch. 5', 'Khan Academy'] },
    { id: 'sp-2', subject: 'English', topic: 'Essay Structure', estimatedMinutes: 30, priority: 'medium', mastery: 60, recommended: true, resources: ['Purdue OWL', 'Writing Center'] },
    { id: 'sp-3', subject: 'Science', topic: 'Cell Division', estimatedMinutes: 40, priority: 'high', mastery: 45, recommended: true, resources: ['Lab Manual', 'CPS Bio Toolkit'] },
    { id: 'sp-4', subject: 'Spanish', topic: 'Preterite Tense', estimatedMinutes: 25, priority: 'medium', mastery: 55, recommended: false, resources: ['Duolingo', 'Textbook Ch. 8'] },
    { id: 'sp-5', subject: 'Social Studies', topic: 'WWI Causes', estimatedMinutes: 35, priority: 'low', mastery: 70, recommended: false, resources: ['Textbook Ch. 12', 'History.com'] },
  ];
}

export function generateMessageThreads(): MessageThread[] {
  faker.seed(900);
  return [
    {
      id: 'thread-1',
      participants: ['Jordan Williams', 'Ms. Rodriguez'],
      subject: 'Help with Quadratic Equations',
      messages: [
        { id: 'msg-1', senderId: 'student-1', senderName: 'Jordan Williams', content: 'I\'m having trouble understanding the discriminant formula. Can you help?', originalLocale: 'en', timestamp: '2026-04-25T14:30:00Z' },
        { id: 'msg-2', senderId: 'teacher-1', senderName: 'Ms. Rodriguez', content: 'Of course! The discriminant b²-4ac tells you how many solutions a quadratic has. Come to office hours tomorrow.', translatedContent: '¡Por supuesto! El discriminante b²-4ac te dice cuántas soluciones tiene una cuadrática. Ven a las horas de oficina mañana.', originalLocale: 'en', timestamp: '2026-04-25T15:00:00Z' },
      ],
    },
    {
      id: 'thread-2',
      participants: ['Jordan Williams', 'Mr. Thompson'],
      subject: 'Great Gatsby Essay Feedback',
      messages: [
        { id: 'msg-3', senderId: 'teacher-2', senderName: 'Mr. Thompson', content: 'Your essay shows strong analysis. Consider expanding the symbolism section.', originalLocale: 'en', timestamp: '2026-04-24T10:00:00Z' },
        { id: 'msg-4', senderId: 'student-1', senderName: 'Jordan Williams', content: 'Thank you! I\'ll revise that section and resubmit.', originalLocale: 'en', timestamp: '2026-04-24T11:30:00Z' },
      ],
    },
  ];
}

const teachers = generateTeachers(8);
const courses = generateCourses(teachers);
const students = generateStudents(30);

export const mockData = {
  students,
  teachers,
  courses,
  assignments: generateAssignments(courses, 12),
  announcements: generateAnnouncements(courses),
  todos: generateTodoItems(courses),
  liveSessions: generateLiveSessions(courses),
  drillQuestions: generateDrillQuestions(10),
  studyPlan: generateStudyPlan(),
  messageThreads: generateMessageThreads(),
  currentStudent: students[0],
  currentTeacher: teachers[0],
  parentChildren: [students[0], students[1]],
};

export const courseGrades: Record<string, number> = {};
courses.forEach((c, i) => {
  courseGrades[c.id] = [85, 94, 88, 91, 79, 98, 82, 90][i % 8];
});
