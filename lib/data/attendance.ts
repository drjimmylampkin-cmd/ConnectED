/** In-memory attendance store — swap for Prisma when DB is provisioned */

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'TARDY' | 'EXCUSED';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  courseId: string;
  date: string;          // ISO date string YYYY-MM-DD
  status: AttendanceStatus;
  note: string | null;
  recordedBy: string;    // teacher userId
  createdAt: string;
  updatedAt: string;
}

export const ATTENDANCE_RECORDS: AttendanceRecord[] = [
  {
    id: 'att-001', studentId: '00000000-0000-0000-0000-000000000001',
    courseId: 'course-001', date: '2026-04-28', status: 'PRESENT',
    note: null, recordedBy: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-28T09:00:00Z', updatedAt: '2026-04-28T09:00:00Z',
  },
  {
    id: 'att-002', studentId: '00000000-0000-0000-0000-000000000001',
    courseId: 'course-001', date: '2026-04-27', status: 'TARDY',
    note: 'Arrived 10 minutes late', recordedBy: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-27T09:10:00Z', updatedAt: '2026-04-27T09:10:00Z',
  },
  {
    id: 'att-003', studentId: '00000000-0000-0000-0000-000000000001',
    courseId: 'course-001', date: '2026-04-25', status: 'ABSENT',
    note: null, recordedBy: '00000000-0000-0000-0000-000000000002',
    createdAt: '2026-04-25T09:00:00Z', updatedAt: '2026-04-25T09:00:00Z',
  },
];

export function getAttendanceByCourse(courseId: string, date?: string): AttendanceRecord[] {
  return ATTENDANCE_RECORDS.filter(
    r => r.courseId === courseId && (!date || r.date === date),
  );
}

export function getAttendanceByStudent(studentId: string, courseId?: string): AttendanceRecord[] {
  return ATTENDANCE_RECORDS.filter(
    r => r.studentId === studentId && (!courseId || r.courseId === courseId),
  );
}

export function getAttendanceSummary(studentId: string): {
  total: number; present: number; absent: number; tardy: number; excused: number; pct: number;
} {
  const records = getAttendanceByStudent(studentId);
  const present = records.filter(r => r.status === 'PRESENT').length;
  const absent  = records.filter(r => r.status === 'ABSENT').length;
  const tardy   = records.filter(r => r.status === 'TARDY').length;
  const excused = records.filter(r => r.status === 'EXCUSED').length;
  const total   = records.length;
  return { total, present, absent, tardy, excused, pct: total ? Math.round((present / total) * 100) : 100 };
}
