/**
 * Standardised API response helpers.
 *
 * All Route Handlers should return through these helpers so the client always
 * receives a consistent envelope: { ok, data } or { ok, error }.
 */

import { NextResponse } from 'next/server';
import { AuthorizationError } from '@/lib/rbac/check';
import { AuthError } from '@/lib/auth/session';
import { ValidationError } from '@/lib/api/validate';
import { TenantError } from '@/lib/tenant';
import { logger } from '@/lib/logger';
import { IntegrationConfigError } from '@/lib/integrations/types';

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
  } catch (e) {
    if (e instanceof ValidationError) {
      return NextResponse.json(
        { ok: false, error: e.message, issues: e.issues },
        { status: 400 },
      );
    }
    if (e instanceof AuthError) {
      if (e.statusCode === 403) {
        logger.warn('Authorization denied', { message: e.message });
      }
      return e.statusCode === 401 ? unauthorized(e.message) : forbidden(e.message);
    }
    if (e instanceof IntegrationConfigError) {
      return NextResponse.json({ ok: false, error: e.message }, { status: e.statusCode });
    }
    if (e instanceof AuthorizationError) {
      logger.warn('Authorization denied', { message: e.message });
      return forbidden(e.message);
    }
    if (e instanceof TenantError) {
      logger.warn('Tenant context missing', { message: e.message });
      return forbidden(e.message);
    }
    if (e instanceof Error && 'statusCode' in e && typeof (e as { statusCode?: unknown }).statusCode === 'number') {
      const status = (e as { statusCode: number }).statusCode;
      return NextResponse.json({ ok: false, error: e.message }, { status });
    }
    logger.error('Unhandled API error', {
      error: e instanceof Error ? e.message : String(e),
    });
    return serverError();
  }
}
