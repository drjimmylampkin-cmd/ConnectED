/**
 * Session management — read/write the auth cookie and resolve the current
 * session in Server Components, Route Handlers, and Server Actions.
 *
 * Cookie strategy:
 *  - cxd-session  → short-lived access JWT (httpOnly, Secure, SameSite=Lax)
 *  - cxd-refresh  → long-lived refresh JWT (httpOnly, Secure, SameSite=Lax)
 *
 * Both cookies are HttpOnly so they are never accessible to client-side JS.
 */

import { cookies } from 'next/headers';
import { type ResponseCookies } from 'next/dist/compiled/@edge-runtime/cookies';
import type { SessionPayload, ActiveSession } from '@/types/auth';
import { signToken, verifyToken, hashTokenId } from './jwt';
import {
  AUTH_COOKIE,
  REFRESH_COOKIE,
  SCHOOL_COOKIE,
  TOKEN_TTL_SECONDS,
  REFRESH_TTL_SECONDS,
} from './constants';

// ─── cookie helpers ──────────────────────────────────────────────────────────

const isProd = process.env.NODE_ENV === 'production';

function cookieOpts(maxAge: number) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

// ─── read current session ────────────────────────────────────────────────────

/**
 * Read and verify the access token from the cookie store.
 * Returns null if the cookie is absent or the token is invalid/expired.
 * This is safe to call in Server Components — it does NOT throw.
 */
export async function getSession(): Promise<SessionPayload | null> {
  try {
    const store = await cookies();
    const raw = store.get(AUTH_COOKIE)?.value;
    if (!raw) return null;
    return await verifyToken(raw);
  } catch {
    return null;
  }
}

/**
 * Same as getSession() but throws a typed error for use in Route Handlers.
 */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) throw new AuthError('Unauthorized', 401);

  // Demo mode intentionally has no durable session store. Production route
  // handlers must prove that the JWT jti is present as a hashed, unrevoked
  // user_sessions.token row so stolen/self-signed cookies cannot bypass logout
  // or revocation.
  if (process.env.NEXT_PUBLIC_DEMO_MODE !== 'true') {
    try {
      const { db } = await import('@/lib/db');
      const hashedJti = await hashTokenId(session.jti);
      const stored = await db.userSession.findUnique({ where: { token: hashedJti } });
      if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
        throw new AuthError('Session revoked', 401);
      }
    } catch (error) {
      if (error instanceof AuthError) throw error;
      throw new AuthError('Session verification unavailable', 401);
    }
  }

  return session;
}

/**
 * Return a lightweight ActiveSession for client-safe serialisation
 * (no raw JWT, no permission details).
 */
export async function getActiveSession(): Promise<ActiveSession | null> {
  const session = await getSession();
  if (!session) return null;
  return {
    userId: session.sub,
    email: session.email,
    firstName: session.firstName,
    lastName: session.lastName,
    displayName: `${session.firstName} ${session.lastName}`,
    roles: session.roles,
    schoolId: session.schoolId,
  };
}

// ─── write session ───────────────────────────────────────────────────────────

export interface CreateSessionInput {
  sub: string;
  email: string;
  firstName: string;
  lastName: string;
  roles: SessionPayload['roles'];
  permissions: SessionPayload['permissions'];
  schoolId: string | null;
}

/**
 * Create access + refresh tokens and set both cookies.
 * Call this after a successful login or token refresh.
 *
 * @param cookieWriter  Pass `response.cookies` from a Route Handler, or
 *                      leave undefined to use the Server Action cookie store.
 */
export async function createSession(
  input: CreateSessionInput,
  cookieWriter?: Pick<ResponseCookies, 'set'>,
): Promise<{ accessToken: string; refreshToken: string; jti: string; hashedJti: string; hashedRefreshJti: string }> {
  const jti = crypto.randomUUID();
  const hashedJti = await hashTokenId(jti);

  const refreshJti = crypto.randomUUID();
  const hashedRefreshJti = await hashTokenId(refreshJti);

  const accessToken = await signToken(
    { ...input, jti },
    TOKEN_TTL_SECONDS,
  );
  const refreshToken = await signToken(
    { ...input, jti: refreshJti },
    REFRESH_TTL_SECONDS,
  );

  const writer = cookieWriter ?? (await cookies() as unknown as Pick<ResponseCookies, 'set'>);
  writer.set(AUTH_COOKIE,     accessToken,  cookieOpts(TOKEN_TTL_SECONDS));
  writer.set(REFRESH_COOKIE,  refreshToken, cookieOpts(REFRESH_TTL_SECONDS));

  if (input.schoolId) {
    writer.set(SCHOOL_COOKIE, input.schoolId, cookieOpts(REFRESH_TTL_SECONDS));
  }

  return { accessToken, refreshToken, jti, hashedJti, hashedRefreshJti };
}

/**
 * Clear auth cookies — call on logout.
 */
export async function clearSession(
  cookieWriter?: Pick<ResponseCookies, 'set'>,
): Promise<void> {
  const expired = { httpOnly: true, secure: isProd, sameSite: 'lax' as const, path: '/', maxAge: 0 };
  const writer = cookieWriter ?? (await cookies() as unknown as Pick<ResponseCookies, 'set'>);
  writer.set(AUTH_COOKIE,    '', expired);
  writer.set(REFRESH_COOKIE, '', expired);
  writer.set(SCHOOL_COOKIE,  '', expired);
}

// ─── error ───────────────────────────────────────────────────────────────────

export class AuthError extends Error {
  constructor(message: string, public readonly statusCode: number) {
    super(message);
    this.name = 'AuthError';
  }
}
