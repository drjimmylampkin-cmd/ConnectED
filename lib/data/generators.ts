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

export function generateStudents(count: number): Student[] {
  faker.seed(42);
  return Array.from({ length: count }, (_, i) => ({
    id: `student-${i + 1}`,
    firstName: faker.person.firstName(),
    lastName: faker.person.lastName(),
    email: faker.internet.email({ provider: 'students.cps.edu' }),
    grade: `${faker.number.int({ min: 6, max: 12 })}th`,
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
  return teachers.map((t, i) => ({
    id: `course-${i + 1}`,
    title: `${t.subject} ${faker.helpers.arrayElement(['I', 'II', 'III', 'AP', 'Honors'])}`,
    subject: t.subject,
    teacherId: t.id,
    teacherName: `${t.firstName} ${t.lastName}`,
    grade: '10th',
    enrolledCount: faker.number.int({ min: 18, max: 35 }),
    color: COURSE_COLORS[i % COURSE_COLORS.length],
    description: faker.lorem.sentence(12),
    progress: faker.number.int({ min: 30, max: 95 }),
    nextClass: faker.helpers.arrayElement(['Today, 9:00 AM', 'Today, 11:00 AM', 'Tomorrow, 10:00 AM', 'Wed, 1:00 PM']),
    period: PERIODS[i % PERIODS.length],
  }));
}

export function generateAssignments(courses: Course[], count: number): Assignment[] {
  faker.seed(300);
  return Array.from({ length: count }, (_, i) => {
    const course = faker.helpers.arrayElement(courses);
    const status = faker.helpers.arrayElement(['submitted', 'pending', 'graded', 'missing'] as const);
    const type = faker.helpers.arrayElement(['homework', 'quiz', 'test', 'project'] as const);
    return {
      id: `assignment-${i + 1}`,
      title: `${faker.word.adjective()} ${faker.word.noun()} ${type === 'test' ? 'Exam' : type === 'quiz' ? 'Quiz' : 'Assignment'}`,
      courseId: course.id,
      courseName: course.title,
      dueDate: faker.date.between({ from: '2026-04-05', to: '2026-04-25' }).toISOString().split('T')[0],
      status,
      grade: status === 'graded' ? faker.number.int({ min: 60, max: 100 }) : undefined,
      maxGrade: type === 'test' ? 200 : 100,
      description: faker.lorem.sentence(8),
      type,
      turnitinScore: status === 'submitted' || status === 'graded' ? faker.number.int({ min: 0, max: 40 }) : undefined,
    };
  });
}

export function generateAnnouncements(courses: Course[]): Announcement[] {
  faker.seed(400);
  const types: Array<'district' | 'school' | 'course'> = ['district', 'school', 'course', 'course', 'course'];
  return Array.from({ length: 8 }, (_, i) => {
    const type = types[i % types.length];
    const course = type === 'course' ? faker.helpers.arrayElement(courses) : undefined;
    return {
      id: `announcement-${i + 1}`,
      title: faker.lorem.sentence(5),
      body: faker.lorem.paragraph(2),
      author: type === 'district' ? 'Chicago Public Schools' : type === 'school' ? 'Lincoln Park High School' : course?.teacherName || '',
      date: faker.date.between({ from: '2026-04-01', to: '2026-04-11' }).toISOString().split('T')[0],
      type,
      courseId: course?.id,
      courseName: course?.title,
    };
  });
}

export function generateTodoItems(courses: Course[]): TodoItem[] {
  faker.seed(500);
  return Array.from({ length: 6 }, (_, i) => {
    const course = faker.helpers.arrayElement(courses);
    return {
      id: `todo-${i + 1}`,
      text: faker.lorem.sentence(4),
      completed: i > 3,
      dueDate: faker.date.between({ from: '2026-04-11', to: '2026-04-20' }).toISOString().split('T')[0],
      courseId: course.id,
      courseName: course.title,
      priority: faker.helpers.arrayElement(['low', 'medium', 'high'] as const),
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
      startTime: faker.date.between({ from: '2026-04-11T08:00:00', to: '2026-04-14T16:00:00' }).toISOString(),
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
        { id: 'msg-1', senderId: 'student-1', senderName: 'Jordan Williams', content: 'I\'m having trouble understanding the discriminant formula. Can you help?', originalLocale: 'en', timestamp: '2026-04-10T14:30:00Z' },
        { id: 'msg-2', senderId: 'teacher-1', senderName: 'Ms. Rodriguez', content: 'Of course! The discriminant b²-4ac tells you how many solutions a quadratic has. Come to office hours tomorrow.', translatedContent: '¡Por supuesto! El discriminante b²-4ac te dice cuántas soluciones tiene una cuadrática. Ven a las horas de oficina mañana.', originalLocale: 'en', timestamp: '2026-04-10T15:00:00Z' },
      ],
    },
    {
      id: 'thread-2',
      participants: ['Jordan Williams', 'Mr. Thompson'],
      subject: 'Great Gatsby Essay Feedback',
      messages: [
        { id: 'msg-3', senderId: 'teacher-2', senderName: 'Mr. Thompson', content: 'Your essay shows strong analysis. Consider expanding the symbolism section.', originalLocale: 'en', timestamp: '2026-04-09T10:00:00Z' },
        { id: 'msg-4', senderId: 'student-1', senderName: 'Jordan Williams', content: 'Thank you! I\'ll revise that section and resubmit.', originalLocale: 'en', timestamp: '2026-04-09T11:30:00Z' },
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
