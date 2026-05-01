export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, created, noContent, handleError, notFound, forbidden } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { RUBRICS, CRITERIA, LEVELS, DESCRIPTORS, computeMaxScore } from '@/lib/data/rubrics';

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const addSchema = z.object({
  title:       z.string().min(1).max(256),
  description: z.string().max(1000).optional(),
  weight:      z.number().int().min(1).max(10).default(1),
});

const reorderSchema = z.object({
  order: z.array(z.string()), // criterion IDs in new order
});

const updateSchema = z.object({
  criterionId: z.string(),
  title:       z.string().min(1).max(256).optional(),
  description: z.string().max(1000).nullable().optional(),
  weight:      z.number().int().min(1).max(10).optional(),
});

const deleteSchema = z.object({
  criterionId: z.string(),
});

type Ctx = { params: Promise<{ id: string }> };

// POST — add criterion OR reorder all criteria
export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { id }   = await params;
    const rubricIdx = RUBRICS.findIndex(r => r.id === id);

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const rubric = await (db as any).rubric?.findUnique({ where: { id } });
      if (!rubric) return notFound('Rubric');
      if (rubric.createdBy !== session.sub) return forbidden();
    } else {
      if (rubricIdx === -1) return notFound('Rubric');
      if (RUBRICS[rubricIdx].createdBy !== session.sub) return forbidden();
    }

    const raw = await request.json();

    // Reorder operation
    if (Array.isArray(raw?.order)) {
      const { order } = reorderSchema.parse(raw);
      const now = new Date().toISOString();
      order.forEach((cid, idx) => {
        const c = CRITERIA.find(x => x.id === cid && x.rubricId === id);
        if (c) { c.order = idx; c.updatedAt = now; }
      });
      return ok({ reordered: true });
    }

    // Add criterion
    const body = addSchema.parse(raw);
    const now  = new Date().toISOString();
    const maxOrder = CRITERIA.filter(c => c.rubricId === id).reduce((m, c) => Math.max(m, c.order), -1);

    const criterion = {
      id: crypto.randomUUID(), rubricId: id,
      title: body.title, description: body.description ?? null,
      weight: body.weight, order: maxOrder + 1,
      createdAt: now, updatedAt: now,
    };

    CRITERIA.push(criterion);

    // Update parent maxScore
    const allCriteria = CRITERIA.filter(c => c.rubricId === id);
    const allLevels   = LEVELS.filter(l => l.rubricId === id);
    if (rubricIdx !== -1) {
      RUBRICS[rubricIdx].maxScore = computeMaxScore(allCriteria, allLevels, RUBRICS[rubricIdx].scoringType);
      RUBRICS[rubricIdx].updatedAt = now;
    }

    return created(criterion);
  });
}

// PATCH — update a single criterion
export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const body    = await parseBody(request, updateSchema);

    const rubricIdx = RUBRICS.findIndex(r => r.id === id);
    if (rubricIdx === -1) return notFound('Rubric');
    if (RUBRICS[rubricIdx].createdBy !== session.sub) return forbidden();

    const critIdx = CRITERIA.findIndex(c => c.id === body.criterionId && c.rubricId === id);
    if (critIdx === -1) return notFound('Criterion');

    const now = new Date().toISOString();
    Object.assign(CRITERIA[critIdx], {
      ...(body.title       != null ? { title: body.title }             : {}),
      ...(body.description != null ? { description: body.description } : {}),
      ...(body.weight      != null ? { weight: body.weight }           : {}),
      updatedAt: now,
    });

    // Recompute maxScore if weight changed
    if (body.weight != null) {
      const allCriteria = CRITERIA.filter(c => c.rubricId === id);
      const allLevels   = LEVELS.filter(l => l.rubricId === id);
      RUBRICS[rubricIdx].maxScore = computeMaxScore(allCriteria, allLevels, RUBRICS[rubricIdx].scoringType);
    }

    return ok(CRITERIA[critIdx]);
  });
}

// DELETE — remove a criterion and its descriptors
export async function DELETE(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const body    = await parseBody(request, deleteSchema);

    const rubricIdx = RUBRICS.findIndex(r => r.id === id);
    if (rubricIdx === -1) return notFound('Rubric');
    if (RUBRICS[rubricIdx].createdBy !== session.sub) return forbidden();

    const critIdx = CRITERIA.findIndex(c => c.id === body.criterionId && c.rubricId === id);
    if (critIdx === -1) return notFound('Criterion');

    CRITERIA.splice(critIdx, 1);
    for (let i = DESCRIPTORS.length - 1; i >= 0; i--) {
      if (DESCRIPTORS[i].criterionId === body.criterionId) DESCRIPTORS.splice(i, 1);
    }

    // Re-index orders
    CRITERIA.filter(c => c.rubricId === id)
      .sort((a, b) => a.order - b.order)
      .forEach((c, i) => { c.order = i; });

    const now = new Date().toISOString();
    RUBRICS[rubricIdx].updatedAt = now;
    RUBRICS[rubricIdx].maxScore = computeMaxScore(
      CRITERIA.filter(c => c.rubricId === id),
      LEVELS.filter(l => l.rubricId === id),
      RUBRICS[rubricIdx].scoringType,
    );

    return noContent();
  });
}
