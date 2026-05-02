/**
 * Next.js root middleware — runs on every matched request in the Edge Runtime.
 *
 * Responsibilities:
 *  1. CSRF origin check on mutating API routes
 *  2. Auth / session verification (authMiddleware)
 *  3. Request correlation ID (x-request-id)
 *  4. Security response headers + nonce-based CSP
 */

import { type NextRequest, NextResponse } from 'next/server';
import { authMiddleware } from '@/middleware/auth';

// ─── CSRF ─────────────────────────────────────────────────────────────────────

// Routes that do not require CSRF protection (public, read-only, or already
// protected by other means such as rate-limiting + credential check).
const CSRF_EXEMPT = new Set([
  '/api/auth/login',
  '/api/auth/refresh',
  '/api/auth/logout',
  '/api/health',
  '/api/analytics/events',
]);

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function csrfCheck(request: NextRequest): NextResponse | null {
  const { pathname, method } = { pathname: request.nextUrl.pathname, method: request.method };

  if (!pathname.startsWith('/api/')) return null;
  if (!MUTATING_METHODS.has(method)) return null;
  if (CSRF_EXEMPT.has(pathname)) return null;

  const origin  = request.headers.get('origin');
  const referer = request.headers.get('referer');

  // Server-to-server requests omit Origin — allow them
  if (!origin && !referer) return null;

  const appHost = process.env.NEXTAUTH_URL ?? request.nextUrl.origin;
  const allowed = new URL(appHost).origin;

  const requestOrigin = origin ?? (referer ? new URL(referer).origin : null);
  if (requestOrigin && requestOrigin !== allowed) {
    return NextResponse.json({ ok: false, error: 'CSRF check failed' }, { status: 403 });
  }

  return null;
}

// ─── CSP ──────────────────────────────────────────────────────────────────────

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development';

  // In development Next.js requires 'unsafe-eval' for HMR — remove in prod.
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'unsafe-eval'`
    : `'self' 'nonce-${nonce}'`;

  // style-src: unsafe-inline retained for inline style= attributes which are
  // pervasive in this codebase; nonce added for <style> tags.
  const styleSrc = `'self' 'unsafe-inline' 'nonce-${nonce}'`;

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    `style-src ${styleSrc}`,
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "media-src 'self' blob:",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join('; ');
}

// ─── middleware ───────────────────────────────────────────────────────────────

export async function middleware(request: NextRequest): Promise<NextResponse> {
  // 1. CSRF check — fast-path rejection before auth
  const csrfError = csrfCheck(request);
  if (csrfError) return csrfError;

  // 2. Auth
  const response = await authMiddleware(request);

  // 3. Correlation ID — propagate existing or generate new
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();
  const nonce     = Buffer.from(crypto.randomUUID()).toString('base64');

  // 4. Security headers on non-redirect responses
  if (response.status < 300) {
    response.headers.set('X-Content-Type-Options',    'nosniff');
    response.headers.set('X-Frame-Options',           'DENY');
    response.headers.set('X-XSS-Protection',          '1; mode=block');
    response.headers.set('Referrer-Policy',           'strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy',        'camera=(), microphone=(), geolocation=()');
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    response.headers.set('Content-Security-Policy',   buildCsp(nonce));
    response.headers.set('x-nonce',                   nonce);
    response.headers.set('x-request-id',              requestId);
  }

  return response;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|images/).*)',
  ],
};
