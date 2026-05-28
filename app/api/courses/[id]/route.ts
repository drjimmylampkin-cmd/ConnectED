/**
 * GET    /api/courses/[id]  — course detail
 * PATCH  /api/courses/[id]  — update course (teacher owner / admin)
 * DELETE /api/courses/[id]  — soft-delete (admin only)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, err, handleError, noContent } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const patchSchema = z.object({
  title: z.string().min(1).max(256).optional(),
  description: z.string().max(2000).nullable().optional(),
  room: z.string().max(32).nullable().optional(),
  maxEnrollment: z.number().int().min(1).optional(),
  isPublished: z.boolean().optional(),
  syllabus: z.string().nullable().optional(),
  coverImageUrl: z.string().url().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'course',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);

    const course = await db.course.findFirst({
      where: { id, schoolId: guarded.ctx.schoolId },
      include: {
        department: true,
        term: true,
        teachers: {
          include: {
            teacher: {
              select: { id: true, firstName: true, lastName: true, email: true },
            },
          },
        },
        units: { orderBy: { position: 'asc' } },
        assignments: { orderBy: { dueAt: 'asc' } },
      },
    });

    if (!course) {
      return NextResponse.json(err('Course not found'), { status: 404 });
    }

    return ok(course);
  });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'course',
      action: 'write',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const body = patchSchema.parse(await request.json());

    const existing = await db.course.findFirst({
      where: { id, schoolId: guarded.ctx.schoolId },
    });

    if (!existing) {
      return NextResponse.json(err('Course not found'), { status: 404 });
    }

    const updated = await db.course.update({
      where: { id },
      data: body,
    });

    await writeAuditLog({
      schoolId: guarded.ctx.schoolId,
      actorId: guarded.ctx.session.sub,
      targetId: id,
      resource: 'course',
      action: 'update',
      diff: { before: existing, after: updated },
      request,
    });

    return ok(updated);
  });
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'course',
      action: 'delete',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);

    const existing = await db.course.findFirst({
      where: { id, schoolId: guarded.ctx.schoolId },
    });

    if (!existing) {
      return NextResponse.json(err('Course not found'), { status: 404 });
    }

    const updated = await db.course.update({
      where: { id },
      data: { isArchived: true },
    });

    await writeAuditLog({
      schoolId: guarded.ctx.schoolId,
      actorId: guarded.ctx.session.sub,
      targetId: id,
      resource: 'course',
      action: 'archive',
      diff: { before: existing, after: updated },
      request,
    });

    return noContent();
  });
}
