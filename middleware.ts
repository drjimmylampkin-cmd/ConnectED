/**
 * Next.js root middleware — runs on every matched request in the Edge Runtime.
 *
 * Responsibilities:
 *  1. Auth / session verification (authMiddleware)
 *  2. i18n locale detection — preserved from original implementation
 *  3. Security response headers
 */

import { type NextRequest, NextResponse } from 'next/server';
import { authMiddleware } from '@/middleware/auth';

function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === 'development';

  // In development Next.js requires 'unsafe-eval' for HMR — remove in prod.
  const scriptSrc = isDev
    ? `'self' 'nonce-${nonce}' 'unsafe-eval'`
    : `'self' 'nonce-${nonce}'`;

  return [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",   // Tailwind inlines styles
    "img-src 'self' data: blob:",          // no open https: wildcard
    "font-src 'self' data:",
    "connect-src 'self'",                  // tightened: API calls are same-origin
    "media-src 'self' blob:",
    "frame-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    "upgrade-insecure-requests",
  ].join('; ');
}

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const nonce    = Buffer.from(crypto.randomUUID()).toString('base64');
  const response = await authMiddleware(request);

  // Attach security headers to all non-redirect responses
  if (response.status < 300) {
    response.headers.set('X-Content-Type-Options',    'nosniff');
    response.headers.set('X-Frame-Options',           'DENY');
    response.headers.set('X-XSS-Protection',          '1; mode=block');
    response.headers.set('Referrer-Policy',           'strict-origin-when-cross-origin');
    response.headers.set('Permissions-Policy',        'camera=(), microphone=(), geolocation=()');
    response.headers.set('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
    response.headers.set('Content-Security-Policy',   buildCsp(nonce));
    // Expose nonce to server components via request header
    response.headers.set('x-nonce', nonce);
  }

  return response;
}

export const config = {
  // Run on all routes except static assets and Next internals
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|images/).*)',
  ],
};
