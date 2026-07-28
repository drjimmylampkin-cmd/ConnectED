import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ studentId: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'student_data',
      action: 'export',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'privacy.export.student',
      rateLimitMax: 10,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { studentId } = await params;
    const schoolId = guarded.ctx.schoolId;

    const student = await db.user.findFirst({
      where: { id: studentId, schools: { some: { schoolId } } },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentProfile: true,
      },
    });

    if (!student) {
      const error = new Error('Student not found') as Error & { statusCode?: number };
      error.statusCode = 404;
      throw error;
    }

    const [submissions, grades, attendance, riskScores] = await Promise.all([
      db.submission.findMany({
        where: { studentId, assignment: { course: { schoolId } } },
      }),
      db.grade.findMany({ where: { studentId, schoolId } }),
      db.attendanceRecord.findMany({ where: { studentId, schoolId } }),
      db.riskScore.findMany({ where: { studentId, schoolId } }),
    ]);

    await db.auditLog.create({
      data: {
        schoolId,
        actorId: guarded.ctx.session.sub,
        targetId: studentId,
        resource: 'student_data',
        action: 'export',
        diff: { exported: ['profile', 'submissions', 'grades', 'attendance', 'riskScores'] },
      },
    });

    return ok({
      generatedAt: new Date().toISOString(),
      student,
      submissions,
      grades,
      attendance,
      riskScores,
    });
  });
}
