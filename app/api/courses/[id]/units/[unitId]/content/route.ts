/**
 * GET  /api/courses/[id]/units/[unitId]/content
 * POST /api/courses/[id]/units/[unitId]/content
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { CONTENT_ITEMS, getContentByUnit, type ContentItem } from '@/lib/data/courses';

const CONTENT_TYPES = ['PAGE', 'VIDEO', 'AUDIO', 'FILE', 'LINK', 'SCORM', 'H5P', 'QUIZ_EMBED'] as const;

const createSchema = z.object({
  type:         z.enum(CONTENT_TYPES),
  title:        z.string().min(1).max(256),
  body:         z.string().optional(),
  url:          z.string().url().nullable().optional(),
  fileMimeType: z.string().max(128).nullable().optional(),
  duration:     z.number().int().min(0).nullable().optional(),
  position:     z.number().int().min(0).optional(),
  isRequired:   z.boolean().default(true),
});

type Ctx = { params: Promise<{ id: string; unitId: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { unitId } = await params;
    return ok(getContentByUnit(unitId));
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'content', 'write', 'school');

    const { unitId } = await params;
    const body       = await parseBody(req, createSchema);
    const existing   = getContentByUnit(unitId);

    const item: ContentItem = {
      id:           crypto.randomUUID(),
      unitId,
      type:         body.type,
      title:        body.title,
      body:         body.body ?? null,
      url:          body.url ?? null,
      fileMimeType: body.fileMimeType ?? null,
      duration:     body.duration ?? null,
      position:     body.position ?? existing.length,
      isPublished:  false,
      isRequired:   body.isRequired ?? true,
      createdAt:    new Date().toISOString(),
      updatedAt:    new Date().toISOString(),
    };

    CONTENT_ITEMS.push(item);
    return created(item);
  });
}
