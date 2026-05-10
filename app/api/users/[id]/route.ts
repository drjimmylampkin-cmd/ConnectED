/**
 * GET  /api/users/[id]   — fetch a user's public profile
 * PATCH /api/users/[id]  — update own profile (or admin can update any)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can } from '@/lib/rbac/check';
import { ok, notFound, forbidden, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';

const USER_SELECT = {
  id: true, email: true, firstName: true, lastName: true,
  displayName: true, avatarUrl: true, phone: true,
  locale: true, timezone: true, isActive: true,
};

const patchSchema = z.object({
  firstName:   z.string().min(1).max(64).optional(),
  lastName:    z.string().min(1).max(64).optional(),
  displayName: z.string().max(128).nullable().optional(),
  phone:       z.string().max(32).nullable().optional(),
  locale:      z.enum(['en', 'es', 'ar']).optional(),
  timezone:    z.string().max(64).optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const session = await requireSession();
    const { id } = await params;

    const isSelf  = session.sub === id;
    const isAdmin = can(session, 'user', 'read', 'school');
    if (!isSelf && !isAdmin) return forbidden();

    const { db } = await import('@/lib/db');
    const user = await db.user.findUnique({ where: { id }, select: USER_SELECT });
    if (!user) return notFound('User');
    return ok(user);
  });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const session = await requireSession();
    const { id } = await params;

    const isSelf  = session.sub === id;
    const isAdmin = can(session, 'user', 'write', 'school');
    if (!isSelf && !isAdmin) return forbidden();

    const body = await parseBody(req, patchSchema);

    const { db } = await import('@/lib/db');
    const existing = await db.user.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return notFound('User');
    const user = await db.user.update({ where: { id }, data: body, select: USER_SELECT });
    return ok(user);
  });
}
