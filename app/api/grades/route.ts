/**
 * GET /api/grades?courseId=&studentId=
 *
 * Returns the gradebook view for a course (teacher) or the current student's
 * grades across all enrolled courses.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can } from '@/lib/rbac/check';
import { ok, forbidden, handleError } from '@/lib/api/response';
import { db } from '@/lib/db';

const querySchema = z.object({
  courseId:  z.string().uuid().optional(),
  studentId: z.string().uuid().optional(),
});

type AssignmentRow = {
  id: string;
  courseId: string;
  title: string;
  type: string;
  category: string;
  pointsPossible: number | { toNumber: () => number };
  weight: number | { toNumber: () => number };
  dueAt: Date | null;
};

type SubmissionRow = {
  id: string;
  assignmentId: string;
  studentId: string;
  score: number | { toNumber: () => number } | null;
  status: string;
  submittedAt: Date | null;
  isLate: boolean;
};

function toNumber(v: number | { toNumber: () => number } | null | undefined): number {
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  return v.toNumber();
}

function computeGrade(
  subs: SubmissionRow[],
  assignments: AssignmentRow[],
): { numeric: number; letter: string; byCategory: Record<string, number> } {
  const byCategory: Record<string, { earned: number; possible: number }> = {};

  for (const a of assignments) {
    const sub = subs.find(s => s.assignmentId === a.id);
    const cat = a.category;
    if (!byCategory[cat]) byCategory[cat] = { earned: 0, possible: 0 };

    const possible = toNumber(a.pointsPossible) * toNumber(a.weight);
    byCategory[cat].possible += possible;
    if (sub?.score != null) {
      byCategory[cat].earned += toNumber(sub.score) * toNumber(a.weight);
    }
  }

  const categories = Object.entries(byCategory).filter(([, v]) => v.possible > 0);
  if (categories.length === 0) return { numeric: 0, letter: 'N/A', byCategory: {} };

  const totalEarned   = categories.reduce((s, [, v]) => s + v.earned, 0);
  const totalPossible = categories.reduce((s, [, v]) => s + v.possible, 0);
  const numeric = totalPossible > 0 ? Math.round((totalEarned / totalPossible) * 1000) / 10 : 0;

  const letter =
    numeric >= 90 ? 'A' :
    numeric >= 80 ? 'B' :
    numeric >= 70 ? 'C' :
    numeric >= 60 ? 'D' : 'F';

  const byPct: Record<string, number> = {};
  for (const [cat, v] of Object.entries(byCategory)) {
    byPct[cat] = v.possible > 0 ? Math.round((v.earned / v.possible) * 1000) / 10 : 0;
  }

  return { numeric, letter, byCategory: byPct };
}

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session   = await requireSession();
    const rawParams = Object.fromEntries(request.nextUrl.searchParams);
    const params    = querySchema.parse(rawParams);
    const { courseId, studentId } = params;

    // ── Teacher / admin: full gradebook for a course ──────────────────────────
    if (courseId && can(session, 'grade', 'read', 'school')) {
      const assignments = await db.assignment.findMany({
        where: { courseId, isPublished: true },
        orderBy: { dueAt: 'asc' },
      });

      const subs = await db.submission.findMany({
        where: { assignmentId: { in: assignments.map((a: AssignmentRow) => a.id) } },
        include: { student: { select: { id: true, firstName: true, lastName: true } } },
      });

      const studentMap: Record<string, typeof subs> = {};
      for (const s of subs) {
        (studentMap[s.studentId] ??= []).push(s);
      }

      const gradebook = Object.entries(studentMap).map(([sid, studentSubs]) => {
        const { numeric, letter, byCategory } = computeGrade(studentSubs, assignments);
        const first = studentSubs[0] as { student?: { firstName: string; lastName: string } };
        return {
          studentId:   sid,
          studentName: first.student ? `${first.student.firstName} ${first.student.lastName}` : sid,
          numeric, letter, byCategory,
          submissions: studentSubs,
        };
      });

      return ok({ courseId, assignments, gradebook });
    }

    // ── Student: own grades ───────────────────────────────────────────────────
    const targetId = (can(session, 'grade', 'read', 'school') && studentId) ? studentId : session.sub;
    if (targetId !== session.sub && !can(session, 'grade', 'read', 'school')) return forbidden();

    const enrollments = await db.enrollment.findMany({
      where:   { studentId: targetId, status: 'ACTIVE' },
      include: { course: { select: { id: true, title: true, subject: true } } },
    });

    // Batch: 1 query for all assignments + 1 query for all submissions (no N+1)
    const courseIds = enrollments.map((enr: { course: { id: string } }) => enr.course.id);
    const allAssignments = await db.assignment.findMany({
      where: { courseId: { in: courseIds }, isPublished: true },
    });
    const allSubs = await db.submission.findMany({
      where: { studentId: targetId, assignmentId: { in: allAssignments.map((a: AssignmentRow) => a.id) } },
    });

    const assignmentsByCourse = new Map<string, AssignmentRow[]>();
    for (const a of allAssignments) {
      const list = assignmentsByCourse.get(a.courseId) ?? [];
      list.push(a);
      assignmentsByCourse.set(a.courseId, list);
    }
    const subsByAssignment = new Map<string, SubmissionRow>();
    for (const s of allSubs) subsByAssignment.set(s.assignmentId, s);

    const byCourse = enrollments.map((enr: { course: { id: string; title: string; subject: string } }) => {
      const course      = enr.course;
      const assignments = assignmentsByCourse.get(course.id) ?? [];
      const courseSubs  = assignments.map((a) => subsByAssignment.get(a.id)).filter(Boolean) as SubmissionRow[];
      const { numeric, letter, byCategory } = computeGrade(courseSubs, assignments);
      return {
        course: { id: course.id, title: course.title, subject: course.subject },
        numeric, letter, byCategory,
        assignments: assignments.map((a: AssignmentRow) => ({
          ...a,
          submission: subsByAssignment.get(a.id) ?? null,
        })),
      };
    });

    const graded         = byCourse.filter(c => c.numeric > 0);
    const overallNumeric = graded.length > 0
      ? graded.reduce((sum, c) => sum + c.numeric, 0) / graded.length
      : 0;

    return ok({ studentId: targetId, overallNumeric: Math.round(overallNumeric * 10) / 10, courses: byCourse });
  });
}
