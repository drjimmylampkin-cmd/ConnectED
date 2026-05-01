/** POST /api/admin/enrollment — enroll student  DELETE — unenroll */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';

export const runtime = 'nodejs';

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const bodySchema = z.object({
  studentId: z.string().min(1),
  courseId:  z.string().min(1),
});

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'user', 'write', 'school');
    const { studentId, courseId } = await parseBody(req, bodySchema);

    if (isDev()) {
      return ok({ enrolled: true, studentId, courseId });
    }

    const { db } = await import('@/lib/db');
    // Check course capacity
    const course = await db.course.findFirst({
      where: { id: courseId, schoolId: session.schoolId },
    });
    if (!course) throw new Error('Course not found');

    const count = await (db as any).enrollment?.count({ where: { courseId } }) ?? 0;
    const cap   = (course as any).capacity ?? 9999;
    if (count >= cap) throw new Error('Course is at capacity');

    await (db as any).enrollment?.upsert({
      where:  { studentId_courseId: { studentId, courseId } },
      create: { studentId, courseId, enrolledAt: new Date(), schoolId: session.schoolId },
      update: { enrolledAt: new Date() },
    });

    return ok({ enrolled: true, studentId, courseId });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'user', 'write', 'school');
    const { studentId, courseId } = await parseBody(req, bodySchema);

    if (isDev()) {
      return ok({ unenrolled: true, studentId, courseId });
    }

    const { db } = await import('@/lib/db');
    await (db as any).enrollment?.deleteMany({ where: { studentId, courseId } });

    return ok({ unenrolled: true, studentId, courseId });
  });
}
