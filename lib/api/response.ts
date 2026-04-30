/**
 * Standardised API response helpers.
 *
 * All Route Handlers should return through these helpers so the client always
 * receives a consistent envelope: { ok, data } or { ok, error }.
 */

import { NextResponse } from 'next/server';
import { AuthorizationError } from '@/lib/rbac/check';
import { AuthError } from '@/lib/auth/session';

// ─── success ─────────────────────────────────────────────────────────────────

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, data }, { status });
}

export function created<T>(data: T): NextResponse {
  return ok(data, 201);
}

export function noContent(): NextResponse {
  return new NextResponse(null, { status: 204 });
}

// ─── errors ──────────────────────────────────────────────────────────────────

export function badRequest(message: string): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status: 400 });
}

export function unauthorized(message = 'Unauthorized'): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status: 401 });
}

export function forbidden(message = 'Forbidden'): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status: 403 });
}

export function notFound(resource = 'Resource'): NextResponse {
  return NextResponse.json({ ok: false, error: `${resource} not found` }, { status: 404 });
}

export function conflict(message: string): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status: 409 });
}

export function serverError(message = 'Internal server error'): NextResponse {
  return NextResponse.json({ ok: false, error: message }, { status: 500 });
}

/** Generic error helper — returns `{ ok: false, error }` as a plain JSON value (not NextResponse). Use in route handlers that construct their own NextResponse. */
export function err(message: string, details?: unknown): { ok: false; error: string; details?: unknown } {
  return details !== undefined ? { ok: false, error: message, details } : { ok: false, error: message };
}

// ─── catch-all handler ───────────────────────────────────────────────────────

/**
 * Wrap a Route Handler body in this to auto-convert known errors to responses.
 *
 * Usage:
 *   export async function GET(req) {
 *     return handleError(async () => {
 *       const session = await requireSession();
 *       ...
 *       return ok(data);
 *     });
 *   }
 */
export async function handleError(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof AuthError) {
      return err.statusCode === 401 ? unauthorized(err.message) : forbidden(err.message);
    }
    if (err instanceof AuthorizationError) {
      return forbidden(err.message);
    }
    if (process.env.NODE_ENV === 'development') {
      console.error('[API Error]', err);
    }
    return serverError();
  }
}
