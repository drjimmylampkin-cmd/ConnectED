/**
 * GET  /api/courses/[id]/assignments   — list assignments for a course
 * POST /api/courses/[id]/assignments   — create assignment (teacher/admin)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, created, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

const TYPES = [
  'HOMEWORK',
  'QUIZ',
  'TEST',
  'PROJECT',
  'LAB',
  'DISCUSSION',
  'ESSAY',
  'EXTRA_CREDIT',
] as const;

const paramsSchema = z.object({ id: z.string().uuid() });

const createSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().max(5000).optional(),
  type: z.enum(TYPES),
  category: z.string().default('classwork'),
  pointsPossible: z.number().min(0).max(1000),
  weight: z.number().min(0).max(10).default(1.0),
  dueAt: z.string().datetime().nullable().optional(),
  availableFrom: z.string().datetime().nullable().optional(),
  allowLateSubmit: z.boolean().default(true),
  latePenaltyPct: z.number().min(0).max(100).default(0),
  submissionType: z.string().default('online_text'),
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
      resource: 'assignment',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const assignments = await db.assignment.findMany({
      where: { courseId: id },
      orderBy: [{ dueAt: 'asc' }, { createdAt: 'asc' }],
    });

    return ok(assignments);
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'assignment',
      action: 'write',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const course = await assertCourseInSchool(id, guarded.ctx.schoolId);
    if (!course) return NextResponse.json(err('Course not found'), { status: 404 });

    const body = createSchema.parse(await request.json());

    const assignment = await db.assignment.create({
      data: {
        courseId: id,
        title: body.title,
        description: body.description ?? null,
        type: body.type,
        category: body.category,
        pointsPossible: body.pointsPossible,
        weight: body.weight,
        dueAt: body.dueAt ? new Date(body.dueAt) : null,
        availableFrom: body.availableFrom ? new Date(body.availableFrom) : null,
        allowLateSubmit: body.allowLateSubmit,
        latePenaltyPct: body.latePenaltyPct,
        submissionType: body.submissionType,
        isPublished: false,
      },
    });

    return created(assignment);
  });
}
