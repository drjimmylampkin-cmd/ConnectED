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
import { validateCsrfOrigin } from '@/lib/security/csrf';

// ─── CSRF ─────────────────────────────────────────────────────────────────────

function csrfCheck(request: NextRequest): NextResponse | null {
  const result = validateCsrfOrigin({
    method: request.method,
    pathname: request.nextUrl.pathname,
    origin: request.headers.get('origin'),
    referer: request.headers.get('referer'),
    requestOrigin: request.nextUrl.origin,
    configuredAppUrl: process.env.NEXTAUTH_URL,
  });

  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.reason }, { status: 403 });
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

  const styleSrc = isDev
    ? `'self' 'unsafe-inline' 'nonce-${nonce}'`
    : `'self' 'nonce-${nonce}'`;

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

  // 2. Correlation ID — propagate existing or generate new before auth so
  // route handlers receive it on the forwarded request headers.
  const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

  // Edge-safe base64 nonce generation (Buffer is unavailable in Edge runtime).
  const nonceBytes = crypto.getRandomValues(new Uint8Array(16));
  const nonce = btoa(String.fromCharCode(...Array.from(nonceBytes)));

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-request-id', requestId);
  requestHeaders.set('x-nonce', nonce);

  // 3. Auth
  const response = await authMiddleware(request, requestHeaders);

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
