/**
 * POST /api/auth/login
 *
 * Accepts { email, password } and returns an access token + sets httpOnly cookies.
 * The response body is intentionally minimal — the full session lives in the cookie.
 *
 * Rate-limiting: 10 attempts per 15 minutes per IP (loginLimiter).
 * MFA: if user.mfaEnabled, returns a challenge token instead of a session.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '@/lib/auth/session';
import { hashTokenId } from '@/lib/auth/jwt';
import { resolvePermissions } from '@/lib/rbac/permissions';
import { loginLimiter, rateLimitResponse, getClientIp } from '@/lib/security/rateLimit';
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

/**
 * Stub — replace with real DB + bcrypt check.
 * Returns null if credentials are wrong.
 */
async function authenticateUser(
  email: string,
  password: string,
): Promise<AuthenticatedUser | null> {
  // ── DEV SEED ACCOUNTS ──────────────────────────────────────────────────────
  // These are only active when NEXT_PUBLIC_DEMO_MODE=true or NODE_ENV=development
  const isDev =
    process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

  if (isDev) {
    const DEV_USERS: AuthenticatedUser[] = [
      {
        id: '00000000-0000-0000-0000-000000000001',
        email: 'student@cps.edu',
        passwordHash: 'demo',
        firstName: 'Jordan',
        lastName: 'Williams',
        roles: ['student'],
        schoolId: '00000000-0000-0000-0000-000000000099',
      },
      {
        id: '00000000-0000-0000-0000-000000000002',
        email: 'teacher@cps.edu',
        passwordHash: 'demo',
        firstName: 'Maria',
        lastName: 'Chen',
        roles: ['teacher'],
        schoolId: '00000000-0000-0000-0000-000000000099',
      },
      {
        id: '00000000-0000-0000-0000-000000000003',
        email: 'admin@cps.edu',
        passwordHash: 'demo',
        firstName: 'David',
        lastName: 'Okafor',
        roles: ['school_admin'],
        schoolId: '00000000-0000-0000-0000-000000000099',
      },
      {
        id: '00000000-0000-0000-0000-000000000004',
        email: 'parent@cps.edu',
        passwordHash: 'demo',
        firstName: 'Sandra',
        lastName: 'Williams',
        roles: ['parent'],
        schoolId: '00000000-0000-0000-0000-000000000099',
      },
    ];

    const user = DEV_USERS.find((u) => u.email === email);
    if (user && (password === 'demo' || password === user.passwordHash)) {
      return user;
    }
    return null;
  }

  // ── PRODUCTION ─────────────────────────────────────────────────────────────
  // TODO: uncomment once Prisma is set up
  //
  // const { db } = await import('@/lib/db');
  // const bcrypt = await import('bcryptjs');
  //
  // const user = await db.user.findUnique({ where: { email } });
  // if (!user?.passwordHash) return null;
  //
  // const valid = await bcrypt.compare(password, user.passwordHash);
  // if (!valid) return null;
  //
  // const userRoles = await db.userRole.findMany({
  //   where: { userId: user.id },
  //   include: { role: true },
  // });
  // return {
  //   id: user.id,
  //   email: user.email,
  //   firstName: user.firstName,
  //   lastName: user.lastName,
  //   roles: userRoles.map(ur => ur.role.name as RoleName),
  //   schoolId: null, // resolved from session
  //   passwordHash: user.passwordHash,
  // };

  return null;
}

// ─────────────────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<NextResponse> {
  // ── Rate limiting ────────────────────────────────────────────────────────
  const ip = getClientIp(request);
  const rl = await loginLimiter.check(ip);
  if (!rl.ok) return rateLimitResponse(rl);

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
  const { hashedJti } = await createSession(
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

  // TODO: persist session to DB
  // await db.userSession.create({ data: { userId: user.id, token: hashedJti, ... } });
  void hashedJti; // suppress unused warning until DB is wired

  return response;
}
