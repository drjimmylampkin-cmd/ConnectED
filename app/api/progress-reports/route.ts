/** GET /api/progress-reports  */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, handleError } from '@/lib/api/response';
import { parseQuery } from '@/lib/api/validate';

export const runtime = 'nodejs';

interface CourseGrade {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  grade: string;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
}

interface StudentReport {
  studentId: string;
  firstName: string;
  lastName: string;
  gpa: number;
  attendance: number;
  courses: CourseGrade[];
}

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const querySchema = z.object({
  period:    z.string().optional(),
  studentId: z.string().optional(),
  courseId:  z.string().optional(),
});

function pctToGrade(p: number): string {
  if (p >= 97) return 'A+'; if (p >= 93) return 'A'; if (p >= 90) return 'A-';
  if (p >= 87) return 'B+'; if (p >= 83) return 'B'; if (p >= 80) return 'B-';
  if (p >= 77) return 'C+'; if (p >= 73) return 'C'; if (p >= 70) return 'C-';
  if (p >= 67) return 'D+'; if (p >= 63) return 'D'; return 'F';
}

const DEMO_STUDENTS = [
  { id: 'st-1', firstName: 'Jordan',  lastName: 'Williams', gpaBase: 3.7, attendance: 97 },
  { id: 'st-2', firstName: 'Amara',   lastName: 'Johnson',  gpaBase: 3.4, attendance: 94 },
  { id: 'st-3', firstName: 'Carlos',  lastName: 'Rivera',   gpaBase: 3.1, attendance: 91 },
  { id: 'st-4', firstName: 'Priya',   lastName: 'Nair',     gpaBase: 3.9, attendance: 99 },
  { id: 'st-5', firstName: 'Marcus',  lastName: 'Lee',      gpaBase: 2.8, attendance: 90 },
  { id: 'st-6', firstName: 'Sofia',   lastName: 'Reyes',    gpaBase: 3.6, attendance: 95 },
];

const DEMO_COURSES = [
  { courseId: 'c-1', courseTitle: 'AP English Literature', courseCode: 'ENG401',  percentage: 91, trend: 'up'     as const },
  { courseId: 'c-2', courseTitle: 'Algebra II',            courseCode: 'MATH302', percentage: 88, trend: 'stable' as const },
  { courseId: 'c-3', courseTitle: 'AP US History',         courseCode: 'HIST401', percentage: 95, trend: 'up'     as const },
  { courseId: 'c-4', courseTitle: 'Chemistry',             courseCode: 'SCI301',  percentage: 83, trend: 'down'   as const },
];

function buildDemoReports(): StudentReport[] {
  return DEMO_STUDENTS.map(s => ({
    studentId:  s.id,
    firstName:  s.firstName,
    lastName:   s.lastName,
    gpa:        s.gpaBase,
    attendance: s.attendance,
    courses:    DEMO_COURSES.map(c => {
      const pct = Math.max(60, Math.min(100, c.percentage + Math.round((Math.random() - 0.5) * 8)));
      return { ...c, percentage: pct, grade: pctToGrade(pct) };
    }),
  }));
}

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'grade', 'read', 'school');
    const q = parseQuery(req, querySchema);

    if (isDev()) {
      let reports = buildDemoReports();
      if (q.studentId) reports = reports.filter(r => r.studentId === q.studentId);
      return ok({ reports, total: reports.length, period: q.period ?? 'q3' });
    }

    const { db } = await import('@/lib/db');
    // Query grades grouped by student for the given period
    const grades = await (db as any).grade?.findMany({
      where: {
        ...(q.studentId  ? { studentId: q.studentId }  : {}),
        ...(q.courseId   ? { courseId:  q.courseId }   : {}),
        ...(q.period     ? { period:    q.period }      : {}),
        schoolId: session.schoolId,
      },
      include: { student: true, course: true },
    }) ?? [];

    // Group by student
    const byStudent = new Map<string, StudentReport>();
    for (const g of grades) {
      if (!byStudent.has(g.studentId)) {
        byStudent.set(g.studentId, {
          studentId:  g.studentId,
          firstName:  g.student?.firstName ?? '',
          lastName:   g.student?.lastName  ?? '',
          gpa:        0,
          attendance: 100,
          courses:    [],
        });
      }
      const report = byStudent.get(g.studentId)!;
      const pct = Math.round((g.pointsEarned / g.pointsPossible) * 100);
      report.courses.push({
        courseId:    g.courseId,
        courseTitle: g.course?.title ?? '',
        courseCode:  g.course?.code  ?? '',
        grade:       pctToGrade(pct),
        percentage:  pct,
        trend:       'stable',
      });
    }

    const reports = Array.from(byStudent.values());
    return ok({ reports, total: reports.length, period: q.period ?? '' });
  });
}

// Saved report snapshots (dev mode in-memory)
const SAVED_REPORTS: Array<{ id: string; studentId: string; data: unknown; createdAt: string; updatedAt: string }> = [];

const saveSchema = z.object({
  studentId: z.string().min(1),
  data:      z.record(z.unknown()),
  id:        z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'report', 'read', 'school');

    const { parseBody } = await import('@/lib/api/validate');
    const body = await parseBody(req, saveSchema);
    const now  = new Date().toISOString();

    if (body.id) {
      const idx = SAVED_REPORTS.findIndex(r => r.id === body.id);
      if (idx === -1) { const { notFound } = await import('@/lib/api/response'); return notFound('Report'); }
      SAVED_REPORTS[idx] = { ...SAVED_REPORTS[idx], data: body.data, updatedAt: now };
      return ok({ report: SAVED_REPORTS[idx] });
    }

    const report = { id: crypto.randomUUID(), studentId: body.studentId, data: body.data, createdAt: now, updatedAt: now };
    SAVED_REPORTS.push(report);
    return ok({ report });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'report', 'read', 'school');

    const id  = new URL(req.url).searchParams.get('id');
    if (!id)  { const { badRequest } = await import('@/lib/api/response'); return badRequest('id is required'); }
    const idx = SAVED_REPORTS.findIndex(r => r.id === id);
    if (idx === -1) { const { notFound } = await import('@/lib/api/response'); return notFound('Report'); }
    SAVED_REPORTS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
