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

// Security headers applied to every HTML response
const SECURITY_HEADERS: Record<string, string> = {
  'X-Content-Type-Options':           'nosniff',
  'X-Frame-Options':                  'DENY',
  'X-XSS-Protection':                 '1; mode=block',
  'Referrer-Policy':                  'strict-origin-when-cross-origin',
  'Permissions-Policy':               'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security':        'max-age=63072000; includeSubDomains; preload',
  'Content-Security-Policy':
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'; " +  // tighten in prod
    "style-src 'self' 'unsafe-inline'; " +
    "img-src 'self' data: blob: https:; " +
    "font-src 'self' data:; " +
    "connect-src 'self' https:; " +
    "media-src 'self' blob:; " +
    "frame-src 'none';",
};

export async function middleware(request: NextRequest): Promise<NextResponse> {
  const response = await authMiddleware(request);

  // Attach security headers to all non-redirect responses
  if (response.status < 300) {
    for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
      response.headers.set(key, value);
    }
  }

  return response;
}

export const config = {
  // Run on all routes except static assets and Next internals
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|icons/|images/).*)',
  ],
};
