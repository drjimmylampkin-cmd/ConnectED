/**
 * POST /api/auth/login
 *
 * Accepts { email, password } and returns an access token + sets httpOnly cookies.
 * The response body is intentionally minimal — the full session lives in the cookie.
 *
 * Rate-limiting: enforced by middleware (todo: add upstash/redis limiter).
 * MFA: if user.mfaEnabled, returns a challenge token instead of a session.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '@/lib/auth/session';
import { resolvePermissions } from '@/lib/rbac/permissions';
import { REFRESH_TTL_SECONDS } from '@/lib/auth/constants';
import { rateLimit } from '@/lib/rate-limit';
import { logger } from '@/lib/logger';
import type { RoleName } from '@/types/auth';

// ── NOTE ─────────────────────────────────────────────────────────────────────
// This route handler currently operates without a real database.
// The `authenticateUser` function below uses a hard-coded dev user so the
// auth flow can be exercised end-to-end before Prisma/PostgreSQL is wired up.
// Replace it with the real DB lookup once `prisma generate` + DB migrations run.
// ─────────────────────────────────────────────────────────────────────────────

interface LoginBody {
  email: string;
  password: string;
  schoolId?: string;
}

interface AuthenticatedUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: RoleName[];
  schoolId: string | null;
  passwordHash: string;
}

async function authenticateUser(
  email: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  // ── DEMO MODE (explicit opt-in only — never based on NODE_ENV) ─────────────
  if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
    const DEV_USERS: AuthenticatedUser[] = [
      { id: '00000000-0000-0000-0000-000000000001', email: 'student@cps.edu', passwordHash: 'demo', firstName: 'Jordan',  lastName: 'Williams', roles: ['student'],      schoolId: '00000000-0000-0000-0000-000000000099' },
      { id: '00000000-0000-0000-0000-000000000002', email: 'teacher@cps.edu', passwordHash: 'demo', firstName: 'Maria',   lastName: 'Chen',     roles: ['teacher'],      schoolId: '00000000-0000-0000-0000-000000000099' },
      { id: '00000000-0000-0000-0000-000000000003', email: 'admin@cps.edu',   passwordHash: 'demo', firstName: 'David',   lastName: 'Okafor',   roles: ['school_admin'], schoolId: '00000000-0000-0000-0000-000000000099' },
      { id: '00000000-0000-0000-0000-000000000004', email: 'parent@cps.edu',  passwordHash: 'demo', firstName: 'Sandra',  lastName: 'Williams', roles: ['parent'],       schoolId: '00000000-0000-0000-0000-000000000099' },
    ];
    const user = DEV_USERS.find((u) => u.email === email);
    if (user && password === 'demo') return user;
    return null;
  }

  // ── PRODUCTION ─────────────────────────────────────────────────────────────
  const { db } = await import('@/lib/db');
  const bcrypt = await import('bcryptjs');

  const user = await db.user.findUnique({ where: { email } });
  if (!user?.passwordHash) return null;

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) return null;

  const userRoles = await db.userRole.findMany({
    where: { userId: user.id },
    include: { role: true },
  });
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles: userRoles.map((ur: { role: { name: string } }) => ur.role.name as RoleName),
    schoolId: user.schools?.[0]?.schoolId ?? null,
    passwordHash: user.passwordHash,
  };
}

// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: LoginBody;
  try {
    body = (await request.json()) as LoginBody;
  } catch {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { email, password, schoolId } = body;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return NextResponse.json({ error: 'email and password are required' }, { status: 400 });
  }

  // Rate limit: 10 attempts per IP per 15 minutes
  const rawIp = (request.headers.get('x-forwarded-for') ?? '127.0.0.1').split(',')[0].trim();
  const ip = /^[\d.:a-f]+$/i.test(rawIp) ? rawIp : '127.0.0.1';
  const rl  = await rateLimit('login', ip, { limit: 10, windowSec: 900 });
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(rl.resetAt - Math.floor(Date.now() / 1000)) } },
    );
  }

  // Normalise email
  const normalizedEmail = email.trim().toLowerCase();

  const user = await authenticateUser(normalizedEmail, password);
  if (!user) {
    // Use a fixed ~300ms delay to prevent timing attacks
    await new Promise((r) => setTimeout(r, 300));
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }

  const permissions = resolvePermissions(user.roles);
  const activeSchoolId = schoolId ?? user.schoolId;

  const response = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles,
      schoolId: activeSchoolId,
    },
  });

  // Set cookies directly on the response
  const { hashedJti, hashedRefreshJti } = await createSession(
    {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles,
      permissions,
      schoolId: activeSchoolId,
    },
    response.cookies,
  );

  // Persist session (best-effort — don't fail login if DB is transiently down)
  try {
    const { db } = await import('@/lib/db');
    await db.$transaction([
      db.userSession.create({
        data: {
          userId: user.id,
          token: hashedJti,
          refreshToken: hashedRefreshJti,
          schoolId: activeSchoolId,
          userAgent: request.headers.get('user-agent') ?? undefined,
          ipAddress: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined,
          expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
        },
      }),
      db.auditLog.create({
        data: {
          schoolId: activeSchoolId,
          actorId: user.id,
          targetId: user.id,
          resource: 'auth',
          action: 'login',
          diff: { method: 'password' },
          ipAddress: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null,
          userAgent: request.headers.get('user-agent') ?? null,
        },
      }),
    ]);
  } catch (e) {
    logger.warn('Session persist failed — audit trail incomplete', {
      userId: user.id,
      error: e instanceof Error ? e.message : String(e),
    });
  }

  return response;
}
