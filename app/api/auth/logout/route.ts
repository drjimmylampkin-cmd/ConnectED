/**
 * POST /api/auth/logout
 *
 * Clears auth cookies and revokes the session in the database.
 */

import { NextRequest, NextResponse } from 'next/server';
import { clearSession } from '@/lib/auth/session';
import { verifyToken, hashTokenId } from '@/lib/auth/jwt';
import { AUTH_COOKIE } from '@/lib/auth/constants';
import { logger } from '@/lib/logger';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true });

  // Revoke session in DB (best-effort — don't fail logout if DB is down)
  try {
    const token = request.cookies.get(AUTH_COOKIE)?.value;
    if (token) {
      const payload = await verifyToken(token);
      const hashedJti = await hashTokenId(payload.jti);

      const { db } = await import('@/lib/db');

      await db.userSession.updateMany({
        where: { token: hashedJti },
        data: { revokedAt: new Date() },
      });

      // L1: Write logout to audit log
      await db.auditLog.create({
        data: {
          userId: payload.sub,
          action: 'auth.logout',
          resourceType: 'session',
          resourceId: hashedJti,
          schoolId: payload.schoolId ?? null,
          ipAddress: (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || null,
          userAgent: request.headers.get('user-agent') ?? null,
        },
      }).catch((e: unknown) =>
        logger.warn('Failed to write logout audit log', { userId: payload.sub, error: String(e) }),
      );
    }
  } catch {
    // Ignore — still clear cookies
  }

  await clearSession(response.cookies);
  return response;
}
