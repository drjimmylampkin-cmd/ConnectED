/**
 * GET  /api/courses/[id]/units/[unitId]/content
 * POST /api/courses/[id]/units/[unitId]/content
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, created, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

const CONTENT_TYPES = ['PAGE', 'VIDEO', 'AUDIO', 'FILE', 'LINK', 'SCORM', 'H5P', 'QUIZ_EMBED'] as const;

const paramsSchema = z.object({
  id: z.string().uuid(),
  unitId: z.string().uuid(),
});

const createSchema = z.object({
  type: z.enum(CONTENT_TYPES),
  title: z.string().min(1).max(256),
  body: z.string().optional(),
  url: z.string().url().nullable().optional(),
  fileMimeType: z.string().max(128).nullable().optional(),
  duration: z.number().int().min(0).nullable().optional(),
  position: z.number().int().min(0).optional(),
  isRequired: z.boolean().default(true),
});

type Ctx = { params: Promise<{ id: string; unitId: string }> };

async function assertUnitInSchool(unitId: string, courseId: string, schoolId: string) {
  return db.courseUnit.findFirst({
    where: { id: unitId, courseId, course: { schoolId } },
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

    const { id, unitId } = paramsSchema.parse(await params);
    const unit = await assertUnitInSchool(unitId, id, guarded.ctx.schoolId);
    if (!unit) return NextResponse.json(err('Unit not found'), { status: 404 });

    const items = await db.contentItem.findMany({
      where: { unitId },
      orderBy: { position: 'asc' },
    });

    return ok(items);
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

    const { id, unitId } = paramsSchema.parse(await params);
    const unit = await assertUnitInSchool(unitId, id, guarded.ctx.schoolId);
    if (!unit) return NextResponse.json(err('Unit not found'), { status: 404 });

    const body = createSchema.parse(await request.json());

    const position =
      body.position ??
      (await db.contentItem.count({ where: { unitId } }));

    const item = await db.contentItem.create({
      data: {
        unitId,
        type: body.type,
        title: body.title,
        body: body.body ?? null,
        url: body.url ?? null,
        fileMimeType: body.fileMimeType ?? null,
        duration: body.duration ?? null,
        position,
        isRequired: body.isRequired ?? true,
      },
    });

    return created(item);
  });
}
