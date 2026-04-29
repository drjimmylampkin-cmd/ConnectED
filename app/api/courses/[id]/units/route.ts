/**
 * GET  /api/courses/[id]/units   — list units for a course
 * POST /api/courses/[id]/units   — create a unit (teacher / admin)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { getCourseById, COURSE_UNITS, getUnitsByCourse, type CourseUnit } from '@/lib/data/courses';

const createSchema = z.object({
  title:       z.string().min(1).max(256),
  description: z.string().max(2000).optional(),
  position:    z.number().int().min(0).optional(),
  unlockAt:    z.string().datetime().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;
    if (!getCourseById(id)) return notFound('Course');
    return ok(getUnitsByCourse(id));
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'content', 'write', 'school');

    const { id } = await params;
    if (!getCourseById(id)) return notFound('Course');

    const body  = await parseBody(req, createSchema);
    const units = getUnitsByCourse(id);

    const unit: CourseUnit = {
      id:          crypto.randomUUID(),
      courseId:    id,
      title:       body.title,
      description: body.description ?? null,
      position:    body.position ?? units.length,
      isPublished: false,
      unlockAt:    body.unlockAt ?? null,
      createdAt:   new Date().toISOString(),
      updatedAt:   new Date().toISOString(),
    };

    COURSE_UNITS.push(unit);
    return created(unit);
  });
}
