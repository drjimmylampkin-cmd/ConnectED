export type Role = 'student' | 'teacher' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar: string;
  grade?: string;
  school?: string;
  subject?: string;
}

export interface Course {
  id: string;
  title: string;
  subject: string;
  teacher: string;
  teacherId: string;
  grade: string;
  students: number;
  color: string;
  description: string;
  progress?: number;
  nextClass?: string;
  school: string;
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
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  author: string;
  date: string;
  courseId?: string;
  courseName?: string;
  type: 'school' | 'course' | 'district';
}

export interface GradeEntry {
  assignmentId: string;
  assignmentTitle: string;
  courseId: string;
  courseName: string;
  grade: number;
  maxGrade: number;
  date: string;
  type: 'homework' | 'quiz' | 'test' | 'project';
}

export const currentUser: User = {
  id: 'u1',
  name: 'Jordan Williams',
  email: 'jwilliams@students.cps.edu',
  role: 'student',
  avatar: 'JW',
  grade: '10th',
  school: 'Lincoln Park High School',
};

export const courses: Course[] = [
  {
    id: 'c1',
    title: 'Algebra II',
    subject: 'Mathematics',
    teacher: 'Ms. Rodriguez',
    teacherId: 't1',
    grade: '10th',
    students: 28,
    color: '#003087',
    description: 'Advanced algebra topics including quadratic equations, polynomials, and functions.',
    progress: 65,
    nextClass: 'Today, 9:00 AM',
    school: 'Lincoln Park High School',
  },
  {
    id: 'c2',
    title: 'AP English Literature',
    subject: 'English',
    teacher: 'Mr. Thompson',
    teacherId: 't2',
    grade: '10th',
    students: 24,
    color: '#C8102E',
    description: 'Analysis of literature, writing skills, and critical thinking through classic texts.',
    progress: 72,
    nextClass: 'Today, 11:00 AM',
    school: 'Lincoln Park High School',
  },
  {
    id: 'c3',
    title: 'World History',
    subject: 'Social Studies',
    teacher: 'Dr. Patel',
    teacherId: 't3',
    grade: '10th',
    students: 30,
    color: '#1a7a4a',
    description: 'Survey of world civilizations from ancient times through the modern era.',
    progress: 58,
    nextClass: 'Tomorrow, 10:00 AM',
    school: 'Lincoln Park High School',
  },
  {
    id: 'c4',
    title: 'Biology',
    subject: 'Science',
    teacher: 'Ms. Chen',
    teacherId: 't4',
    grade: '10th',
    students: 26,
    color: '#F5A800',
    description: 'Study of living organisms, cellular biology, genetics, and ecosystems.',
    progress: 80,
    nextClass: 'Wed, 1:00 PM',
    school: 'Lincoln Park High School',
  },
  {
    id: 'c5',
    title: 'Spanish II',
    subject: 'World Language',
    teacher: 'Señora Martinez',
    teacherId: 't5',
    grade: '10th',
    students: 22,
    color: '#7c3aed',
    description: 'Intermediate Spanish language skills including grammar, conversation, and culture.',
    progress: 45,
    nextClass: 'Thu, 2:00 PM',
    school: 'Lincoln Park High School',
  },
  {
    id: 'c6',
    title: 'Physical Education',
    subject: 'PE',
    teacher: 'Coach Davis',
    teacherId: 't6',
    grade: '10th',
    students: 32,
    color: '#0891b2',
    description: 'Physical fitness, team sports, and health education.',
    progress: 90,
    nextClass: 'Fri, 3:00 PM',
    school: 'Lincoln Park High School',
  },
];

export const assignments: Assignment[] = [
  {
    id: 'a1',
    title: 'Quadratic Equations Problem Set',
    courseId: 'c1',
    courseName: 'Algebra II',
    dueDate: '2026-04-13',
    status: 'pending',
    maxGrade: 100,
    description: 'Complete problems 1-20 from Chapter 5 on quadratic equations.',
    type: 'homework',
  },
  {
    id: 'a2',
    title: 'The Great Gatsby Essay',
    courseId: 'c2',
    courseName: 'AP English Literature',
    dueDate: '2026-04-15',
    status: 'submitted',
    maxGrade: 100,
    description: 'Write a 5-paragraph essay analyzing symbolism in The Great Gatsby.',
    type: 'homework',
  },
  {
    id: 'a3',
    title: 'WWI Causes Research Paper',
    courseId: 'c3',
    courseName: 'World History',
    dueDate: '2026-04-20',
    status: 'pending',
    maxGrade: 150,
    description: 'Research and write a 3-page paper on the causes of World War I.',
    type: 'project',
  },
  {
    id: 'a4',
    title: 'Cell Division Quiz',
    courseId: 'c4',
    courseName: 'Biology',
    dueDate: '2026-04-12',
    status: 'graded',
    grade: 88,
    maxGrade: 100,
    description: 'Quiz covering mitosis and meiosis.',
    type: 'quiz',
  },
  {
    id: 'a5',
    title: 'Spanish Vocabulary Chapter 8',
    courseId: 'c5',
    courseName: 'Spanish II',
    dueDate: '2026-04-11',
    status: 'missing',
    maxGrade: 50,
    description: 'Complete vocabulary exercises for Chapter 8.',
    type: 'homework',
  },
  {
    id: 'a6',
    title: 'Algebra Midterm Exam',
    courseId: 'c1',
    courseName: 'Algebra II',
    dueDate: '2026-04-18',
    status: 'pending',
    maxGrade: 200,
    description: 'Midterm covering chapters 1-5.',
    type: 'test',
  },
  {
    id: 'a7',
    title: 'Poetry Analysis',
    courseId: 'c2',
    courseName: 'AP English Literature',
    dueDate: '2026-04-10',
    status: 'graded',
    grade: 95,
    maxGrade: 100,
    description: 'Analyze a poem of your choice using literary devices.',
    type: 'homework',
  },
];

export const announcements: Announcement[] = [
  {
    id: 'an1',
    title: 'CPS Spring Break Reminder',
    body: 'Spring Break runs from April 22–26, 2026. All schools will be closed. Classes resume April 27th. Enjoy your break!',
    author: 'Chicago Public Schools',
    date: '2026-04-10',
    type: 'district',
  },
  {
    id: 'an2',
    title: 'Parent-Teacher Conferences',
    body: 'Parent-teacher conferences are scheduled for April 17th from 4–8 PM. Please sign up for a time slot with each of your teachers.',
    author: 'Lincoln Park High School',
    date: '2026-04-09',
    type: 'school',
  },
  {
    id: 'an3',
    title: 'Algebra Midterm Study Guide Available',
    body: 'The study guide for the upcoming Algebra II midterm is now posted in the resources section. Office hours are available Monday and Wednesday.',
    author: 'Ms. Rodriguez',
    date: '2026-04-11',
    courseId: 'c1',
    courseName: 'Algebra II',
    type: 'course',
  },
  {
    id: 'an4',
    title: 'AP Literature Book Club Meeting',
    body: 'Join us this Thursday at 3:30 PM in Room 214 for our optional book club discussion of The Great Gatsby.',
    author: 'Mr. Thompson',
    date: '2026-04-08',
    courseId: 'c2',
    courseName: 'AP English Literature',
    type: 'course',
  },
  {
    id: 'an5',
    title: 'Biology Lab Safety Training Required',
    body: 'All students must complete the online lab safety training before our next lab session. Link is in the course materials section.',
    author: 'Ms. Chen',
    date: '2026-04-07',
    courseId: 'c4',
    courseName: 'Biology',
    type: 'course',
  },
];

export const grades: GradeEntry[] = [
  { assignmentId: 'a7', assignmentTitle: 'Poetry Analysis', courseId: 'c2', courseName: 'AP English Literature', grade: 95, maxGrade: 100, date: '2026-04-10', type: 'homework' },
  { assignmentId: 'a4', assignmentTitle: 'Cell Division Quiz', courseId: 'c4', courseName: 'Biology', grade: 88, maxGrade: 100, date: '2026-04-12', type: 'quiz' },
  { assignmentId: 'ag1', assignmentTitle: 'Spanish Chapter 7 Test', courseId: 'c5', courseName: 'Spanish II', grade: 82, maxGrade: 100, date: '2026-04-05', type: 'test' },
  { assignmentId: 'ag2', assignmentTitle: 'History DBQ Essay', courseId: 'c3', courseName: 'World History', grade: 91, maxGrade: 100, date: '2026-04-03', type: 'project' },
  { assignmentId: 'ag3', assignmentTitle: 'Algebra Chapter 4 Test', courseId: 'c1', courseName: 'Algebra II', grade: 78, maxGrade: 100, date: '2026-03-28', type: 'test' },
  { assignmentId: 'ag4', assignmentTitle: 'Romeo & Juliet Analysis', courseId: 'c2', courseName: 'AP English Literature', grade: 93, maxGrade: 100, date: '2026-03-25', type: 'project' },
  { assignmentId: 'ag5', assignmentTitle: 'Genetics Worksheet', courseId: 'c4', courseName: 'Biology', grade: 96, maxGrade: 100, date: '2026-03-20', type: 'homework' },
];

export const courseGPA: Record<string, number> = {
  c1: 85,
  c2: 94,
  c3: 88,
  c4: 91,
  c5: 79,
  c6: 98,
};
