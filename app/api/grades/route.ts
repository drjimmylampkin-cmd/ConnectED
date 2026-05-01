/**
 * GET   /api/grades?courseId=&studentId=  — gradebook / student grades
 * POST  /api/grades                       — manually create/override a submission score
 * PATCH /api/grades                       — update an existing submission score
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can, assertCan } from '@/lib/rbac/check';
import { ok, created, forbidden, badRequest, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { COURSES, getCoursesByStudent } from '@/lib/data/courses';
import {
  ASSIGNMENTS, SUBMISSIONS, getAssignmentsByCourse,
  getSubmissionsByStudent, computeGrade,
} from '@/lib/data/assessments';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    const params   = request.nextUrl.searchParams;
    const courseId = params.get('courseId');
    const studentId = params.get('studentId');

    // ── Teacher / admin: full gradebook for a course ──────────────────────────
    if (courseId && can(session, 'grade', 'read', 'school')) {
      const assignments = getAssignmentsByCourse(courseId);
      const subs        = SUBMISSIONS.filter(s => s.assignmentId && assignments.some(a => a.id === s.assignmentId));

      // Group by student
      const studentMap: Record<string, typeof subs> = {};
      for (const s of subs) {
        (studentMap[s.studentId] ??= []).push(s);
      }

      const gradebook = Object.entries(studentMap).map(([sid, studentSubs]) => {
        const { numeric, letter, byCategory } = computeGrade(studentSubs, assignments);
        const sub = studentSubs[0];
        return {
          studentId:   sid,
          studentName: sub.student ? `${sub.student.firstName} ${sub.student.lastName}` : sid,
          numeric, letter, byCategory,
          submissions: studentSubs,
        };
      });

      return ok({ courseId, assignments, gradebook });
    }

    // ── Student: own grades ───────────────────────────────────────────────────
    const targetId = (can(session, 'grade', 'read', 'school') && studentId) ? studentId : session.sub;
    if (targetId !== session.sub && !can(session, 'grade', 'read', 'school')) return forbidden();

    const courses  = getCoursesByStudent(targetId);
    const allSubs  = getSubmissionsByStudent(targetId);

    const byCourse = courses.map(course => {
      const courseAssignments = getAssignmentsByCourse(course.id);
      const courseSubs        = allSubs.filter(s => courseAssignments.some(a => a.id === s.assignmentId));
      const { numeric, letter, byCategory } = computeGrade(courseSubs, courseAssignments);
      return {
        course:      { id: course.id, title: course.title, subject: course.subject },
        numeric, letter, byCategory,
        assignments: courseAssignments.map(a => ({
          ...a,
          submission: courseSubs.find(s => s.assignmentId === a.id) ?? null,
        })),
      };
    });

    // Overall GPA
    const graded  = byCourse.filter(c => c.numeric > 0);
    const overallNumeric = graded.length > 0
      ? graded.reduce((sum, c) => sum + c.numeric, 0) / graded.length
      : 0;

    return ok({ studentId: targetId, overallNumeric: Math.round(overallNumeric * 10) / 10, courses: byCourse });
  });
}

const scoreSchema = z.object({
  submissionId:  z.string().min(1),
  score:         z.number().min(0).max(10_000),
  feedback:      z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'grade', 'write', 'school');

    const body = await parseBody(request, scoreSchema);
    const sub  = SUBMISSIONS.find(s => s.id === body.submissionId);
    if (!sub) return notFound('Submission');

    sub.score    = body.score;
    sub.feedback = body.feedback ?? sub.feedback;
    sub.gradedAt = new Date().toISOString();
    sub.gradedBy = session.sub;

    return created({ submission: sub });
  });
}

export async function PATCH(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'grade', 'write', 'school');

    const body = await parseBody(request, scoreSchema);
    const sub  = SUBMISSIONS.find(s => s.id === body.submissionId);
    if (!sub) return notFound('Submission');

    sub.score    = body.score;
    sub.feedback = body.feedback ?? sub.feedback;
    sub.gradedAt = new Date().toISOString();
    sub.gradedBy = session.sub;

    return ok({ submission: sub });
  });
}
