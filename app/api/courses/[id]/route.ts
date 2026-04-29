/**
 * GET    /api/courses/[id]  — course detail
 * PATCH  /api/courses/[id]  — update course (teacher owner / admin)
 * DELETE /api/courses/[id]  — soft-delete (admin only)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan, can } from '@/lib/rbac/check';
import { ok, notFound, forbidden, noContent, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { COURSES, getCourseById, getUnitsByCourse } from '@/lib/data/courses';

const patchSchema = z.object({
  title:        z.string().min(1).max(256).optional(),
  description:  z.string().max(2000).nullable().optional(),
  room:         z.string().max(32).nullable().optional(),
  maxEnrollment: z.number().int().min(1).optional(),
  isPublished:  z.boolean().optional(),
  syllabus:     z.string().nullable().optional(),
  coverImageUrl: z.string().url().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const course  = getCourseById(id);
    if (!course) return notFound('Course');

    const units = getUnitsByCourse(id);

    return ok({ ...course, units });
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const course  = getCourseById(id);
    if (!course) return notFound('Course');

    if (!can(session, 'course', 'write', 'school')) return forbidden();

    const body = await parseBody(req, patchSchema);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    Object.assign(course, { ...(body as any), updatedAt: new Date().toISOString() });

    return ok(course);
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'delete', 'school');

    const { id } = await params;
    const idx    = COURSES.findIndex(c => c.id === id);
    if (idx === -1) return notFound('Course');

    COURSES[idx].isArchived = true;
    COURSES[idx].updatedAt  = new Date().toISOString();

    return noContent();
  });
}
