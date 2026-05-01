export const runtime = 'nodejs';

/**
 * PATCH /api/rubrics/:id/descriptors
 *
 * Bulk-upsert descriptor texts for the descriptor matrix.
 * Body: { cells: Record<string, string> }  where key = `${criterionId}:${levelId}`
 *
 * One PATCH replaces all changed cells atomically, suitable for autosave.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, handleError, notFound, forbidden } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { RUBRICS, DESCRIPTORS } from '@/lib/data/rubrics';

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const patchSchema = z.object({
  cells: z.record(z.string()), // { "criterionId:levelId": "descriptor text" }
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;
    const body    = await parseBody(request, patchSchema);

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const rubric = await (db as any).rubric?.findUnique({ where: { id } });
      if (!rubric) return notFound('Rubric');
      if (rubric.createdBy !== session.sub) return forbidden();

      // Upsert each cell in the DB
      await Promise.all(
        Object.entries(body.cells).map(([key, text]) => {
          const [criterionId, levelId] = key.split(':');
          return (db as any).descriptor?.upsert({
            where:  { rubricId_criterionId_levelId: { rubricId: id, criterionId, levelId } },
            create: { id: crypto.randomUUID(), rubricId: id, criterionId, levelId, text },
            update: { text },
          });
        }),
      );

      await (db as any).rubric?.update({ where: { id }, data: { updatedAt: new Date().toISOString() } });
      return ok({ saved: Object.keys(body.cells).length });
    }

    // Dev: in-memory upsert
    const now = new Date().toISOString();
    const rubricIdx = RUBRICS.findIndex(r => r.id === id);
    if (rubricIdx === -1) return notFound('Rubric');
    if (RUBRICS[rubricIdx].createdBy !== session.sub) return forbidden();

    for (const [key, text] of Object.entries(body.cells)) {
      const [criterionId, levelId] = key.split(':');
      const existing = DESCRIPTORS.find(d => d.rubricId === id && d.criterionId === criterionId && d.levelId === levelId);
      if (existing) {
        existing.text      = text;
        existing.updatedAt = now;
      } else {
        DESCRIPTORS.push({
          id: crypto.randomUUID(), rubricId: id, criterionId, levelId,
          text, createdAt: now, updatedAt: now,
        });
      }
    }

    RUBRICS[rubricIdx].updatedAt = now;
    return ok({ saved: Object.keys(body.cells).length });
  });
}

// GET — return all descriptors for a rubric (alternative to inline in GET /rubrics/:id)
export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;
    const descriptors = DESCRIPTORS.filter(d => d.rubricId === id);
    return ok({ descriptors });
  });
}
