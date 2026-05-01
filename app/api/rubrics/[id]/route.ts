export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, noContent, handleError, notFound, forbidden } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import {
  RUBRICS, CRITERIA, LEVELS, DESCRIPTORS,
  getRubricById, computeMaxScore,
} from '@/lib/data/rubrics';

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const updateSchema = z.object({
  title:          z.string().min(1).max(256).optional(),
  description:    z.string().max(2000).nullable().optional(),
  type:           z.enum(['analytic', 'holistic', 'single_point']).optional(),
  educationLevel: z.string().min(1).max(128).optional(),
  scoringType:    z.enum(['weighted', 'equal']).optional(),
  isTemplate:     z.boolean().optional(),
  isPublished:    z.boolean().optional(),
  assignmentId:   z.string().uuid().nullable().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const rubric = await (db as any).rubric?.findUnique({
        where: { id },
        include: { criteria: { orderBy: { order: 'asc' } }, levels: { orderBy: { order: 'asc' } }, descriptors: true },
      });
      if (!rubric) return notFound('Rubric');
      return ok(rubric);
    }

    const rubric = getRubricById(id);
    if (!rubric) return notFound('Rubric');
    return ok(rubric);
  });
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const body    = await parseBody(request, updateSchema);

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const existing = await (db as any).rubric?.findUnique({ where: { id } });
      if (!existing) return notFound('Rubric');
      if (existing.createdBy !== session.sub) return forbidden();
      const updated = await (db as any).rubric?.update({ where: { id }, data: { ...body, updatedAt: new Date().toISOString(), version: { increment: 1 } } });
      return ok(updated);
    }

    const idx = RUBRICS.findIndex(r => r.id === id);
    if (idx === -1) return notFound('Rubric');
    if (RUBRICS[idx].createdBy !== session.sub) return forbidden();

    const now = new Date().toISOString();
    Object.assign(RUBRICS[idx], { ...body, updatedAt: now, version: RUBRICS[idx].version + 1 });

    // Recompute maxScore if scoringType changed
    if (body.scoringType) {
      const criteria = CRITERIA.filter(c => c.rubricId === id);
      const levels   = LEVELS.filter(l => l.rubricId === id);
      RUBRICS[idx].maxScore = computeMaxScore(criteria, levels, RUBRICS[idx].scoringType);
    }

    return ok(getRubricById(id));
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const existing = await (db as any).rubric?.findUnique({ where: { id } });
      if (!existing) return notFound('Rubric');
      if (existing.createdBy !== session.sub) return forbidden();
      await (db as any).rubric?.delete({ where: { id } });
      return noContent();
    }

    const idx = RUBRICS.findIndex(r => r.id === id);
    if (idx === -1) return notFound('Rubric');
    if (RUBRICS[idx].createdBy !== session.sub) return forbidden();

    RUBRICS.splice(idx, 1);
    // Cascade delete from in-memory stores
    const cids = CRITERIA.filter(c => c.rubricId === id).map(c => c.id);
    for (let i = CRITERIA.length - 1; i >= 0; i--)    { if (CRITERIA[i].rubricId === id)    CRITERIA.splice(i, 1); }
    for (let i = LEVELS.length - 1; i >= 0; i--)      { if (LEVELS[i].rubricId === id)      LEVELS.splice(i, 1); }
    for (let i = DESCRIPTORS.length - 1; i >= 0; i--) { if (DESCRIPTORS[i].rubricId === id) DESCRIPTORS.splice(i, 1); }
    void cids;

    return noContent();
  });
}
