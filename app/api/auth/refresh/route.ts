/**
 * GET /api/auth/refresh?redirect=<path>
 *
 * Called by the Edge middleware when the access token is expired but a refresh
 * token exists. Validates the refresh token, issues a new access token, and
 * redirects back to the original path.
 *
 * Runs in the Node.js runtime (not Edge) so it can access the database.
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyToken, hashTokenId } from '@/lib/auth/jwt';
import { createSession, clearSession } from '@/lib/auth/session';
import { resolvePermissions } from '@/lib/rbac/permissions';
import { REFRESH_COOKIE, REFRESH_TTL_SECONDS } from '@/lib/auth/constants';
import type { RoleName } from '@/types/auth';

export const runtime = 'nodejs';

// Allowlist of paths the refresh endpoint may redirect to after token renewal.
// Prevents open-redirect attacks via a crafted ?redirect=https://evil.com
const SAFE_REDIRECT_PREFIXES = ['/', '/student', '/teacher', '/parent', '/admin', '/counselor', '/courses', '/settings'];

function sanitizeRedirect(raw: string | null): string {
  if (!raw) return '/student';
  try {
    // Reject anything that looks like an absolute URL (has a host)
    const u = new URL(raw, 'http://localhost');
    if (u.hostname !== 'localhost') return '/student';
    const path = u.pathname + (u.search ? u.search : '');
    if (SAFE_REDIRECT_PREFIXES.some(p => (p === '/' ? path === '/' : path === p || path.startsWith(p + '/')))) return path;
  } catch {
    // not a valid URL
  }
  return '/student';
}

export async function GET(request: NextRequest): Promise<NextResponse> {
  const redirectPath = sanitizeRedirect(request.nextUrl.searchParams.get('redirect'));
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  if (!refreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', redirectPath);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const payload = await verifyToken(refreshToken);

    // Verify refresh token has not been revoked. Refresh is fail-closed: if
    // the durable session row is unavailable, the user must sign in again.
    const hashed = await hashTokenId(payload.jti);
    const { db } = await import('@/lib/db');
    const existingSession = await db.userSession.findUnique({ where: { refreshToken: hashed } });
    if (!existingSession || existingSession.revokedAt || existingSession.expiresAt < new Date()) {
      throw new Error('Revoked');
    }

    const permissions = resolvePermissions(payload.roles as RoleName[]);

    const response = NextResponse.redirect(new URL(redirectPath, request.url));
    const rotated = await createSession(
      {
        sub: payload.sub,
        email: payload.email,
        firstName: payload.firstName,
        lastName: payload.lastName,
        roles: payload.roles as RoleName[],
        permissions,
        schoolId: payload.schoolId,
      },
      response.cookies,
    );

    await db.$transaction([
      db.userSession.update({ where: { id: existingSession.id }, data: { revokedAt: new Date() } }),
      db.userSession.create({
        data: {
          userId: payload.sub,
          token: rotated.hashedJti,
          refreshToken: rotated.hashedRefreshJti,
          schoolId: payload.schoolId,
          userAgent: request.headers.get('user-agent') ?? undefined,
          ipAddress: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined,
          expiresAt: new Date(Date.now() + REFRESH_TTL_SECONDS * 1000),
        },
      }),
      db.auditLog.create({
        data: {
          schoolId: payload.schoolId,
          actorId: payload.sub,
          targetId: payload.sub,
          resource: 'auth',
          action: 'refresh',
          diff: { revokedSessionId: existingSession.id },
          ipAddress: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null,
          userAgent: request.headers.get('user-agent') ?? null,
        },
      }),
    ]);

    return response;
  } catch {
    // Refresh token invalid — clear everything and send to login
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('redirect', redirectPath);
    const response = NextResponse.redirect(loginUrl);
    await clearSession(response.cookies);
    return response;
  }
}
