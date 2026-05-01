/** In-memory enrollment store with student roster detail */

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  gradeLevel: number;
  enrolledAt: string;
  status: 'ACTIVE' | 'DROPPED' | 'COMPLETED';
}

export const ENROLLMENTS: Enrollment[] = [
  { id: 'enr-001', courseId: 'course-001', studentId: '00000000-0000-0000-0000-000000000001', studentName: 'Jordan Williams', studentEmail: 'student@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-002', courseId: 'course-001', studentId: 'student-002', studentName: 'Aisha Johnson', studentEmail: 'aisha@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-003', courseId: 'course-001', studentId: 'student-003', studentName: 'Marcus Rodriguez', studentEmail: 'marcus@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-004', courseId: 'course-001', studentId: 'student-004', studentName: 'Priya Patel', studentEmail: 'priya@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-005', courseId: 'course-001', studentId: 'student-005', studentName: 'DeShawn Thompson', studentEmail: 'deshawn@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-006', courseId: 'course-002', studentId: '00000000-0000-0000-0000-000000000001', studentName: 'Jordan Williams', studentEmail: 'student@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
  { id: 'enr-007', courseId: 'course-002', studentId: 'student-002', studentName: 'Aisha Johnson', studentEmail: 'aisha@cps.edu', gradeLevel: 10, enrolledAt: '2026-01-15T00:00:00Z', status: 'ACTIVE' },
];

export function getEnrollmentsByCourse(courseId: string, status?: 'ACTIVE' | 'DROPPED' | 'COMPLETED'): Enrollment[] {
  return ENROLLMENTS.filter(e => e.courseId === courseId && (!status || e.status === status));
}

export function getEnrollmentsByStudent(studentId: string): Enrollment[] {
  return ENROLLMENTS.filter(e => e.studentId === studentId && e.status === 'ACTIVE');
}

/** Returns all students NOT yet enrolled in a course (for the enrollment manager) */
export function getUnenrolledStudents(courseId: string, schoolStudentIds: string[]): string[] {
  const enrolled = new Set(ENROLLMENTS.filter(e => e.courseId === courseId).map(e => e.studentId));
  return schoolStudentIds.filter(id => !enrolled.has(id));
}
