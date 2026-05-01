/**
 * GET    /api/sessions/[id]  — fetch a single live session
 * PATCH  /api/sessions/[id]  — update status, end time, recording URL (teacher/admin)
 * DELETE /api/sessions/[id]  — delete a session (teacher/admin)
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { LIVE_SESSIONS } from '@/lib/data/sessions';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;
    const session = LIVE_SESSIONS.find(s => s.id === id);
    if (!session) return notFound('Session');
    return ok({ session });
  });
}

const patchSchema = z.object({
  status:        z.enum(['scheduled', 'active', 'ended']).optional(),
  title:         z.string().min(1).max(256).optional(),
  description:   z.string().max(2000).nullable().optional(),
  endTime:       z.string().datetime().nullable().optional(),
  recordingUrl:  z.string().url().nullable().optional(),
  meetingUrl:    z.string().url().nullable().optional(),
  participantCount: z.number().int().min(0).optional(),
});

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const auth = await requireSession();
    assertCan(auth, 'course', 'write', 'school');

    const { id } = await params;
    const idx    = LIVE_SESSIONS.findIndex(s => s.id === id);
    if (idx === -1) return notFound('Session');

    const body = await parseBody(req, patchSchema);
    LIVE_SESSIONS[idx] = { ...LIVE_SESSIONS[idx], ...body, updatedAt: new Date().toISOString() };

    return ok({ session: LIVE_SESSIONS[idx] });
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const auth = await requireSession();
    assertCan(auth, 'course', 'write', 'school');

    const { id } = await params;
    const idx    = LIVE_SESSIONS.findIndex(s => s.id === id);
    if (idx === -1) return notFound('Session');

    LIVE_SESSIONS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
