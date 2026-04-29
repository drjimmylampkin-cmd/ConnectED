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

// ── In-memory user store (until Prisma is wired) ───────────────────────────────
// Mirrors the seed data exactly so profile reads return real-looking data.
const MOCK_USERS: Record<string, {
  id: string; email: string; firstName: string; lastName: string;
  displayName: string | null; avatarUrl: string | null; phone: string | null;
  locale: string; timezone: string; isActive: boolean;
}> = {
  '00000000-0000-0000-0000-000000000001': {
    id: '00000000-0000-0000-0000-000000000001', email: 'student@cps.edu',
    firstName: 'Jordan', lastName: 'Williams', displayName: null,
    avatarUrl: null, phone: null, locale: 'en', timezone: 'America/Chicago', isActive: true,
  },
  '00000000-0000-0000-0000-000000000002': {
    id: '00000000-0000-0000-0000-000000000002', email: 'teacher@cps.edu',
    firstName: 'Maria', lastName: 'Chen', displayName: null,
    avatarUrl: null, phone: '(773) 555-0102', locale: 'en', timezone: 'America/Chicago', isActive: true,
  },
  '00000000-0000-0000-0000-000000000003': {
    id: '00000000-0000-0000-0000-000000000003', email: 'admin@cps.edu',
    firstName: 'David', lastName: 'Okafor', displayName: null,
    avatarUrl: null, phone: '(773) 555-0103', locale: 'en', timezone: 'America/Chicago', isActive: true,
  },
  '00000000-0000-0000-0000-000000000004': {
    id: '00000000-0000-0000-0000-000000000004', email: 'parent@cps.edu',
    firstName: 'Sandra', lastName: 'Williams', displayName: null,
    avatarUrl: null, phone: '(773) 555-0104', locale: 'en', timezone: 'America/Chicago', isActive: true,
  },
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

    // Users can read their own profile; school_admin/super_admin can read any
    const isSelf  = session.sub === id;
    const isAdmin = can(session, 'user', 'read', 'school');
    if (!isSelf && !isAdmin) return forbidden();

    const user = MOCK_USERS[id];
    if (!user) return notFound('User');

    // TODO: replace with real DB query
    // const user = await db.user.findUnique({ where: { id }, select: { ... } });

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

    const user = MOCK_USERS[id];
    if (!user) return notFound('User');

    // Apply updates in-memory (swap for db.user.update in production)
    Object.assign(user, body);

    // TODO: await db.user.update({ where: { id }, data: body });

    return ok(user);
  });
}
