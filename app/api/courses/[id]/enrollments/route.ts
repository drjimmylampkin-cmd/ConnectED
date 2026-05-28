/**
 * GET  /api/courses/[id]/enrollments  — list enrolled students (teacher/admin)
 * POST /api/courses/[id]/enrollments  — enroll a student (admin)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, created, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

const paramsSchema = z.object({ id: z.string().uuid() });

const enrollSchema = z.object({
  studentId: z.string().uuid(),
  termId: z.string().uuid().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

async function assertCourseInSchool(courseId: string, schoolId: string) {
  return db.course.findFirst({
    where: { id: courseId, schoolId },
    select: { id: true, termId: true },
  });
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'enrollment',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const enrollments = await db.enrollment.findMany({
      where: { courseId: id, status: 'ACTIVE' },
      include: {
        student: {
          select: {
            userId: true,
            user: { select: { id: true, firstName: true, lastName: true, email: true } },
          },
        },
      },
    });

    return ok({ enrollments, total: enrollments.length });
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'enrollment',
      action: 'write',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const body = enrollSchema.parse(await request.json());

    const termId = body.termId ?? course.termId;
    if (!termId) {
      return NextResponse.json(err('Course has no term and no termId supplied'), { status: 400 });
    }

    const existing = await db.enrollment.findFirst({
      where: { courseId: id, studentId: body.studentId, status: 'ACTIVE' },
    });
    if (existing) {
      return NextResponse.json(err('Student is already enrolled'), { status: 409 });
    }

    const enrollment = await db.enrollment.create({
      data: {
        courseId: id,
        studentId: body.studentId,
        termId,
        status: 'ACTIVE',
      },
    });

    return created(enrollment);
  });
}
