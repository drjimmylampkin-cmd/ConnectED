/**
 * GET   /api/admin/users          — list users in school (paginated, searchable)
 * POST  /api/admin/users          — create user + assign role
 * PATCH /api/admin/users/[id]     — update user (handled via /api/users/[id])
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, conflict, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import type { RoleName } from '@/types/auth';

interface AdminUser {
  id: string; email: string; firstName: string; lastName: string;
  roles: RoleName[]; isActive: boolean; lastLoginAt: string | null; createdAt: string;
}

// In-memory store (mirrors seed users)
const ADMIN_USERS: AdminUser[] = [
  { id: '00000000-0000-0000-0000-000000000001', email: 'student@cps.edu',  firstName: 'Jordan',  lastName: 'Williams', roles: ['student'],      isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
  { id: '00000000-0000-0000-0000-000000000002', email: 'teacher@cps.edu',  firstName: 'Maria',   lastName: 'Chen',     roles: ['teacher'],      isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
  { id: '00000000-0000-0000-0000-000000000003', email: 'admin@cps.edu',    firstName: 'David',   lastName: 'Okafor',   roles: ['school_admin'], isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
  { id: '00000000-0000-0000-0000-000000000004', email: 'parent@cps.edu',   firstName: 'Sandra',  lastName: 'Williams', roles: ['parent'],       isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
  { id: '00000000-0000-0000-0000-000000000005', email: 'student2@cps.edu', firstName: 'Amara',   lastName: 'Johnson',  roles: ['student'],      isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
  { id: '00000000-0000-0000-0000-000000000006', email: 'teacher2@cps.edu', firstName: 'Michael', lastName: 'Torres',   roles: ['teacher'],      isActive: true, lastLoginAt: null, createdAt: '2025-08-01T00:00:00Z' },
];

const querySchema = paginationSchema.extend({
  role:   z.string().optional(),
  search: z.string().optional(),
  active: z.coerce.boolean().optional(),
});

const createSchema = z.object({
  email:     z.string().email().max(320),
  firstName: z.string().min(1).max(64),
  lastName:  z.string().min(1).max(64),
  role:      z.enum(['student', 'teacher', 'school_admin', 'parent', 'counselor']),
  password:  z.string().min(8).optional(),  // optional: admin can trigger invite email
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'user', 'read', 'school');

    const q = parseQuery(request.nextUrl.searchParams, querySchema);

    let users = [...ADMIN_USERS];
    if (q.role)   users = users.filter(u => u.roles.includes(q.role as RoleName));
    if (q.active !== undefined) users = users.filter(u => u.isActive === q.active);
    if (q.search) {
      const s = q.search.toLowerCase();
      users = users.filter(u =>
        u.email.toLowerCase().includes(s) ||
        u.firstName.toLowerCase().includes(s) ||
        u.lastName.toLowerCase().includes(s),
      );
    }

    const page  = q.page  as number;
    const limit = q.limit as number;
    const total = users.length;
    const start = (page - 1) * limit;

    return ok({
      users: users.slice(start, start + limit),
      pagination: paginate(total, page, limit),
    });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'user', 'write', 'school');

    const body    = await parseBody(request, createSchema);
    const exists  = ADMIN_USERS.find(u => u.email === body.email.toLowerCase());
    if (exists)   return conflict('A user with this email already exists');

    const newUser: AdminUser = {
      id:          crypto.randomUUID(),
      email:       body.email.toLowerCase(),
      firstName:   body.firstName,
      lastName:    body.lastName,
      roles:       [body.role as RoleName],
      isActive:    true,
      lastLoginAt: null,
      createdAt:   new Date().toISOString(),
    };

    ADMIN_USERS.push(newUser);

    // TODO: hash password + save to DB, send invite email via queue
    // await enqueueNotification('email', newUser.email, `Welcome to ConnectED! Your account has been created.`, 'Welcome');

    return created(newUser);
  });
}
