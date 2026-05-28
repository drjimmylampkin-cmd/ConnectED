/**
 * GET  /api/courses/[id]/units   — list units for a course
 * POST /api/courses/[id]/units   — create a unit (teacher / admin)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, created, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

const paramsSchema = z.object({ id: z.string().uuid() });

const createSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(2000).optional(),
  position: z.number().int().min(0).optional(),
  unlockAt: z.string().datetime().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

async function assertCourseInSchool(courseId: string, schoolId: string) {
  return db.course.findFirst({
    where: { id: courseId, schoolId },
    select: { id: true },
  });
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'content',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const units = await db.courseUnit.findMany({
      where: { courseId: id },
      orderBy: { position: 'asc' },
    });

    return ok(units);
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'content',
      action: 'write',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const body = createSchema.parse(await request.json());

    const position =
      body.position ??
      (await db.courseUnit.count({ where: { courseId: id } }));

    const unit = await db.courseUnit.create({
      data: {
        courseId: id,
        title: body.title,
        description: body.description ?? null,
        position,
        unlockAt: body.unlockAt ? new Date(body.unlockAt) : null,
      },
    });

    return created(unit);
  });
}
