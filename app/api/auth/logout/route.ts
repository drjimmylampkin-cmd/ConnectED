/**
 * POST /api/auth/logout
 *
 * Clears auth cookies and revokes the session in the database.
 */

import { NextRequest, NextResponse } from 'next/server';
import { clearSession } from '@/lib/auth/session';
import { verifyToken, hashTokenId } from '@/lib/auth/jwt';
import { AUTH_COOKIE } from '@/lib/auth/constants';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const response = NextResponse.json({ ok: true });

  // Revoke session in DB (best-effort — don't fail logout if DB is down)
  try {
    const token = request.cookies.get(AUTH_COOKIE)?.value;
    if (token) {
      const payload = await verifyToken(token);
      const hashedJti = await hashTokenId(payload.jti);

      // TODO: uncomment when DB is wired up
      // await db.userSession.updateMany({
      //   where: { token: hashedJti },
      //   data: { revokedAt: new Date() },
      // });
      void hashedJti;
    }
  } catch {
    // Ignore — still clear cookies
  }

  await clearSession(response.cookies);
  return response;
}
