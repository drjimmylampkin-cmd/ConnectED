/**
 * GET   /api/admin/users   — list users in school (paginated, searchable)
 * POST  /api/admin/users   — create user + assign role
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, created, conflict, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import { db } from '@/lib/db';
import type { RoleName } from '@/types/auth';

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
  password:  z.string().min(8).optional(),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    assertCan(session, 'user', 'read', 'school');

    const q        = parseQuery(request.nextUrl.searchParams, querySchema);
    const schoolId = requireSessionSchoolId(session);
    const page     = q.page  as number;
    const limit    = q.limit as number;

    type UserWhere = {
      schools: { some: { schoolId: string } };
      isActive?: boolean;
      userRoles?: { some: { role: { name: string } } };
      OR?: Array<{
        email?: { contains: string; mode: 'insensitive' };
        firstName?: { contains: string; mode: 'insensitive' };
        lastName?: { contains: string; mode: 'insensitive' };
      }>;
    };

    const where: UserWhere = { schools: { some: { schoolId } } };
    if (q.active !== undefined) where.isActive = q.active as boolean;
    if (q.role)   where.userRoles = { some: { role: { name: q.role as string } } };
    if (q.search) {
      const s = q.search as string;
      where.OR = [
        { email:     { contains: s, mode: 'insensitive' } },
        { firstName: { contains: s, mode: 'insensitive' } },
        { lastName:  { contains: s, mode: 'insensitive' } },
      ];
    }

    const [total, users] = await Promise.all([
      db.user.count({ where }),
      db.user.findMany({
        where,
        orderBy: { lastName: 'asc' },
        skip:  (page - 1) * limit,
        take:  limit,
        select: {
          id: true, email: true, firstName: true, lastName: true,
          isActive: true, lastLoginAt: true, createdAt: true,
          userRoles: { select: { role: { select: { name: true } } } },
        },
      }),
    ]);

    const shaped = users.map((u: {
      id: string; email: string; firstName: string; lastName: string;
      isActive: boolean; lastLoginAt: Date | null; createdAt: Date;
      userRoles: Array<{ role: { name: string } }>;
    }) => ({
      id:          u.id,
      email:       u.email,
      firstName:   u.firstName,
      lastName:    u.lastName,
      roles:       u.userRoles.map(ur => ur.role.name as RoleName),
      isActive:    u.isActive,
      lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
      createdAt:   u.createdAt.toISOString(),
    }));

    return ok({ users: shaped, pagination: paginate(total, page, limit) });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    assertCan(session, 'user', 'write', 'school');

    const body     = await parseBody(request, createSchema);
    const schoolId = requireSessionSchoolId(session);
    const email    = body.email.toLowerCase();

    const existing = await db.user.findUnique({ where: { email } });
    if (existing) return conflict('A user with this email already exists');

    const passwordHash = body.password
      ? await bcrypt.hash(body.password, 12)
      : null;

    // Find the role record for this school
    const roleRecord = await db.role.findFirst({
      where: { name: body.role, schoolId },
    });

    const user = await db.user.create({
      data: {
        email,
        firstName: body.firstName,
        lastName:  body.lastName,
        passwordHash,
        isActive:  true,
        schools: { create: { schoolId, isActive: true } },
        ...(roleRecord ? {
          userRoles: { create: { roleId: roleRecord.id, schoolId } },
        } : {}),
      },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        isActive: true, lastLoginAt: true, createdAt: true,
        userRoles: { select: { role: { select: { name: true } } } },
      },
    });

    return created({
      id:          user.id,
      email:       user.email,
      firstName:   user.firstName,
      lastName:    user.lastName,
      roles:       user.userRoles.map((ur: { role: { name: string } }) => ur.role.name as RoleName),
      isActive:    user.isActive,
      lastLoginAt: null,
      createdAt:   user.createdAt.toISOString(),
    });
  });
}
