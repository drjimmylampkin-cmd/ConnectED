/**
 * Auth middleware helpers — used by the root middleware.ts.
 *
 * Runs in the Edge Runtime (no Node.js APIs).
 * Verifies the JWT, refreshes it if close to expiry, and injects
 * decoded claims into request headers for Server Components.
 */

import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { verifyToken, decodeTokenUnsafe } from '@/lib/auth/jwt';
import type { SessionPayload } from '@/types/auth';
import { AUTH_COOKIE, REFRESH_COOKIE, SCHOOL_COOKIE, TOKEN_TTL_SECONDS } from '@/lib/auth/constants';

// Routes that do NOT require authentication
const PUBLIC_PATHS = new Set([
  '/',
  '/login',
  '/signup',
  '/forgot-password',
  '/reset-password',
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/logout',
]);

// Routes that require a specific role (first match wins)
export const ROLE_GUARDS: Array<{ prefix: string; roles: string[] }> = [
  { prefix: '/admin',    roles: ['super_admin', 'school_admin'] },
  { prefix: '/teacher',  roles: ['super_admin', 'school_admin', 'teacher'] },
  { prefix: '/student',  roles: ['super_admin', 'school_admin', 'student'] },
  { prefix: '/parent',   roles: ['super_admin', 'school_admin', 'parent'] },
  { prefix: '/tutor',    roles: ['super_admin', 'school_admin', 'teacher', 'student'] },
  { prefix: '/live',     roles: ['super_admin', 'school_admin', 'teacher', 'student'] },
];

// How many seconds before expiry we proactively refresh the access token
const REFRESH_THRESHOLD_SECONDS = 5 * 60; // 5 minutes

export function isAuthorizedForPath(pathname: string, roles: readonly string[]): boolean {
  const guard = ROLE_GUARDS.find((g) => pathname.startsWith(g.prefix));
  if (!guard) return true;
  return guard.roles.some((role) => roles.includes(role));
}

export async function authMiddleware(request: NextRequest, forwardedHeaders?: Headers): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  // ── Public routes — always allow ──────────────────────────────────────────
  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith('/_next') || pathname.startsWith('/public')) {
    return NextResponse.next();
  }

  const accessToken  = request.cookies.get(AUTH_COOKIE)?.value ?? null;
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value ?? null;

  // ── No tokens → redirect to login ─────────────────────────────────────────
  if (!accessToken && !refreshToken) {
    return redirectToLogin(request);
  }

  let session: SessionPayload | null = null;

  // ── Try to verify access token ─────────────────────────────────────────────
  if (accessToken) {
    try {
      session = await verifyToken(accessToken);
    } catch {
      // Token is invalid or expired — we'll try to refresh below
      session = null;
    }
  }

  // ── Access token expired / missing — attempt silent refresh ───────────────
  if (!session && refreshToken) {
    // We can't call the DB from the Edge — redirect to the refresh endpoint
    // which runs in Node and can issue a new token pair.
    const refreshUrl = new URL('/api/auth/refresh', request.url);
    refreshUrl.searchParams.set('redirect', pathname);
    return NextResponse.redirect(refreshUrl);
  }

  if (!session) {
    return redirectToLogin(request);
  }

  // ── Role guard ─────────────────────────────────────────────────────────────
  if (!isAuthorizedForPath(pathname, session.roles)) {
    return new NextResponse(null, { status: 403 });
  }

  // ── Proactive token refresh (close to expiry) ──────────────────────────────
  const secsUntilExpiry = session.exp - Math.floor(Date.now() / 1000);
  const shouldRefresh   = secsUntilExpiry < REFRESH_THRESHOLD_SECONDS && !!refreshToken;

  // ── Forward session claims to Server Components via headers ───────────────
  const requestHeaders = new Headers(forwardedHeaders ?? request.headers);
  requestHeaders.set('x-user-id',     session.sub);
  requestHeaders.set('x-user-email',  session.email);
  requestHeaders.set('x-user-roles',  session.roles.join(','));
  requestHeaders.set('x-school-id',   session.schoolId ?? '');

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  if (shouldRefresh) {
    // Signal the client to perform a background refresh
    response.headers.set('x-token-refresh-needed', '1');
  }

  return response;
}

function redirectToLogin(request: NextRequest): NextResponse {
  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('redirect', request.nextUrl.pathname);
  return NextResponse.redirect(loginUrl);
}
