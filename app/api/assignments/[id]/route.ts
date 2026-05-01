/**
 * GET    /api/assignments/[id]  — fetch a single assignment
 * PATCH  /api/assignments/[id]  — update an assignment (teacher/admin)
 * DELETE /api/assignments/[id]  — delete an assignment (teacher/admin)
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can, assertCan } from '@/lib/rbac/check';
import { ok, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { ASSIGNMENTS } from '@/lib/data/assessments';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    const assignment = ASSIGNMENTS.find(a => a.id === id);
    if (!assignment) return notFound('Assignment');

    // Students can only see published assignments
    if (!can(session, 'assignment', 'read', 'school') && !assignment.isPublished) {
      return notFound('Assignment');
    }

    return ok({ assignment });
  });
}

const patchSchema = z.object({
  title:           z.string().min(1).max(300).optional(),
  description:     z.string().max(5000).nullable().optional(),
  pointsPossible:  z.number().min(0).max(10_000).optional(),
  dueAt:           z.string().datetime().nullable().optional(),
  isPublished:     z.boolean().optional(),
  allowLateSubmit: z.boolean().optional(),
  latePenaltyPct:  z.number().min(0).max(100).optional(),
  lockAt:          z.string().datetime().nullable().optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'assignment', 'write', 'school');

    const { id }  = await params;
    const idx     = ASSIGNMENTS.findIndex(a => a.id === id);
    if (idx === -1) return notFound('Assignment');

    const body = await parseBody(req, patchSchema);
    ASSIGNMENTS[idx] = { ...ASSIGNMENTS[idx], ...body, updatedAt: new Date().toISOString() };

    return ok({ assignment: ASSIGNMENTS[idx] });
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'assignment', 'write', 'school');

    const { id } = await params;
    const idx    = ASSIGNMENTS.findIndex(a => a.id === id);
    if (idx === -1) return notFound('Assignment');

    ASSIGNMENTS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
