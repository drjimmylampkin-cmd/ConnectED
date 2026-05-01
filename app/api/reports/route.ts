export const runtime = 'nodejs';

/**
 * GET /api/reports?type=&courseId=&format=
 *
 * Generates exportable reports for admins and teachers.
 *
 * Query params:
 *   type    attendance | grades | enrollment | progress  (required)
 *   courseId  filter to a specific course (optional)
 *   format  json | csv                                  (default: json)
 *   from    ISO date string                             (optional)
 *   to      ISO date string                             (optional)
 *
 * Returns JSON envelope with `rows` for json format,
 * or raw CSV text with content-type text/csv for csv format.
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, badRequest, handleError } from '@/lib/api/response';
import { parseQuery } from '@/lib/api/validate';
import { COURSES } from '@/lib/data/courses';
import { getAttendanceSummary } from '@/lib/data/attendance';
import { ASSIGNMENTS, SUBMISSIONS, computeGrade } from '@/lib/data/assessments';

// Demo student roster — mirrors admin/users seed data
const DEMO_STUDENTS = [
  { id: '00000000-0000-0000-0000-000000000001', firstName: 'Jordan',  lastName: 'Williams' },
  { id: '00000000-0000-0000-0000-000000000005', firstName: 'Amara',   lastName: 'Johnson'  },
];

const querySchema = z.object({
  type:     z.enum(['attendance', 'grades', 'enrollment', 'progress']),
  courseId: z.string().optional(),
  format:   z.enum(['json', 'csv']).default('json'),
  from:     z.string().optional(),
  to:       z.string().optional(),
});

function toCSV(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const escape = (v: string | number | null | undefined) => {
    const s = v == null ? '' : String(v);
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers, ...rows].map(row => row.map(escape).join(',')).join('\n');
}

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'report', 'read', 'school');

    const q = parseQuery(request, querySchema);

    const fromDate = q.from ? new Date(q.from) : null;
    const toDate   = q.to   ? new Date(q.to)   : null;

    // ── Attendance report ─────────────────────────────────────────────────────
    if (q.type === 'attendance') {
      const students = DEMO_STUDENTS;
      const rows = students.map(s => {
        const summary = getAttendanceSummary(s.id);
        return {
          studentId:    s.id,
          firstName:    s.firstName,
          lastName:     s.lastName,
          presentCount: summary.present,
          absentCount:  summary.absent,
          tardyCount:   summary.tardy,
          excusedCount: summary.excused,
          totalDays:    summary.total,
          attendancePct: summary.total > 0 ? Math.round((summary.present / summary.total) * 100) : 0,
        };
      });

      if (q.format === 'csv') {
        const csv = toCSV(
          ['Student ID', 'First Name', 'Last Name', 'Present', 'Absent', 'Tardy', 'Excused', 'Total', 'Attendance %'],
          rows.map(r => [r.studentId, r.firstName, r.lastName, r.presentCount, r.absentCount, r.tardyCount, r.excusedCount, r.totalDays, r.attendancePct]),
        );
        return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="attendance-report.csv"' } });
      }
      return ok({ type: 'attendance', rows, generatedAt: new Date().toISOString() });
    }

    // ── Grades report ─────────────────────────────────────────────────────────
    if (q.type === 'grades') {
      const courses    = q.courseId ? COURSES.filter(c => c.id === q.courseId) : COURSES;
      const rows: object[] = [];

      for (const course of courses) {
        const assignments = ASSIGNMENTS.filter(a => a.courseId === course.id);
        const students    = USERS.filter(u => u.roles.includes('student' as never));
        for (const student of students) {
          const subs = SUBMISSIONS.filter(s => s.studentId === student.id && assignments.some(a => a.id === s.assignmentId));
          const { numeric, letter } = computeGrade(subs, assignments);
          rows.push({
            studentId:  student.id,
            firstName:  student.firstName,
            lastName:   student.lastName,
            courseId:   course.id,
            courseCode: course.code,
            courseTitle: course.title,
            numeric:    Math.round(numeric),
            letter,
          });
        }
      }

      if (q.format === 'csv') {
        const csv = toCSV(
          ['Student ID', 'First Name', 'Last Name', 'Course ID', 'Code', 'Course', 'Numeric', 'Letter'],
          (rows as ReturnType<typeof Object.values>).map((r: Record<string, unknown>) => [r.studentId, r.firstName, r.lastName, r.courseId, r.courseCode, r.courseTitle, r.numeric, r.letter]),
        );
        return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="grades-report.csv"' } });
      }
      return ok({ type: 'grades', rows, generatedAt: new Date().toISOString() });
    }

    // ── Enrollment report ─────────────────────────────────────────────────────
    if (q.type === 'enrollment') {
      const rows = COURSES.map(c => ({
        courseId:       c.id,
        courseCode:     c.code,
        courseTitle:    c.title,
        teacherId:      c.teacherId,
        maxEnrollment:  c.maxEnrollment,
        isPublished:    c.isPublished,
      }));

      if (q.format === 'csv') {
        const csv = toCSV(
          ['Course ID', 'Code', 'Title', 'Teacher ID', 'Max Enrollment', 'Published'],
          rows.map(r => [r.courseId, r.courseCode, r.courseTitle, r.teacherId, r.maxEnrollment, r.isPublished ? 'Yes' : 'No']),
        );
        return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="enrollment-report.csv"' } });
      }
      return ok({ type: 'enrollment', rows, generatedAt: new Date().toISOString() });
    }

    // ── Progress report ───────────────────────────────────────────────────────
    const students = DEMO_STUDENTS;
    const rows = students.map(s => {
      const subs        = SUBMISSIONS.filter(sub => sub.studentId === s.id);
      const gradedSubs  = subs.filter(sub => sub.score !== null && sub.score !== undefined);
      const avgScore    = gradedSubs.length > 0
        ? Math.round(gradedSubs.reduce((acc, sub) => acc + (sub.score ?? 0), 0) / gradedSubs.length) : 0;
      const attendance  = getAttendanceSummary(s.id);
      const attPct      = attendance.total > 0 ? Math.round((attendance.present / attendance.total) * 100) : 100;
      return {
        studentId:      s.id,
        firstName:      s.firstName,
        lastName:       s.lastName,
        submissionsTotal: subs.length,
        submissionsGraded: gradedSubs.length,
        avgScore,
        attendancePct:  attPct,
      };
    });

    if (q.format === 'csv') {
      const csv = toCSV(
        ['Student ID', 'First Name', 'Last Name', 'Submissions', 'Graded', 'Avg Score', 'Attendance %'],
        rows.map(r => [r.studentId, r.firstName, r.lastName, r.submissionsTotal, r.submissionsGraded, r.avgScore, r.attendancePct]),
      );
      return new Response(csv, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="progress-report.csv"' } });
    }
    return ok({ type: 'progress', rows, generatedAt: new Date().toISOString() });
  });
}
