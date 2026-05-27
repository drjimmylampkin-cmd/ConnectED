import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { rateLimit } from '@/lib/rate-limit';
import { err } from '@/lib/api/response';
import type { PermissionScope, SessionPayload } from '@/types/auth';

export interface GuardOptions {
  resource: string;
  action: string;
  scope?: PermissionScope;
  requireSchool?: boolean;
  rateLimitKey?: string;
  rateLimitMax?: number;
  rateLimitWindowSec?: number;
}

export interface GuardContext {
  session: SessionPayload;
  schoolId: string;
  requestId: string | null;
}

export type GuardResult =
  | { ok: true; ctx: GuardContext }
  | { ok: false; response: NextResponse };

/**
 * Shared route middleware: session → school context → RBAC → optional rate
 * limit. Returns a typed context on success, or a ready-to-return error
 * response. Thrown auth/authorization errors keep their own status code rather
 * than collapsing to a single 401.
 */
export async function guardRoute(
  request: NextRequest,
  options: GuardOptions,
): Promise<GuardResult> {
  let session: SessionPayload;
  try {
    session = await requireSession();
  } catch (e) {
    const status =
      e instanceof Error && 'statusCode' in e && typeof (e as { statusCode?: unknown }).statusCode === 'number'
        ? (e as { statusCode: number }).statusCode
        : 401;
    return { ok: false, response: NextResponse.json(err('Unauthorized'), { status }) };
  }

  if (options.requireSchool !== false && !session.schoolId) {
    return { ok: false, response: NextResponse.json(err('School context required'), { status: 400 }) };
  }

  try {
    assertCan(session, options.resource, options.action, options.scope ?? 'school');
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        err(`Forbidden: ${options.resource}:${options.action}:${options.scope ?? 'school'}`),
        { status: 403 },
      ),
    };
  }

  if (options.rateLimitKey) {
    const rl = await rateLimit(options.rateLimitKey, session.sub, {
      limit: options.rateLimitMax ?? 60,
      windowSec: options.rateLimitWindowSec ?? 3600,
    });

    if (!rl.allowed) {
      return {
        ok: false,
        response: NextResponse.json(err('Too many requests'), {
          status: 429,
          headers: { 'Retry-After': String(rl.retryAfter) },
        }),
      };
    }
  }

  return {
    ok: true,
    ctx: {
      session,
      schoolId: session.schoolId ?? '',
      requestId: request.headers.get('x-request-id'),
    },
  };
}
