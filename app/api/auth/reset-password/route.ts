/** POST /api/auth/reset-password */
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { BCRYPT_ROUNDS } from '@/lib/auth/constants';

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const bodySchema = z.object({
  token:    z.string().min(32).max(128),
  password: z.string().min(8).max(128),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  let body: { token: string; password: string };
  try {
    const raw = await request.json() as unknown;
    body = bodySchema.parse(raw);
  } catch {
    return NextResponse.json({ error: 'Token and a new password (min 8 chars) are required.' }, { status: 400 });
  }

  if (isDev()) {
    console.debug('[reset-password] dev mode — password would be reset');
    return NextResponse.json({ ok: true });
  }

  try {
    const { db }          = await import('@/lib/db');
    const { hashTokenId } = await import('@/lib/auth/jwt');
    const bcrypt          = await import('bcryptjs');

    const tokenHash = await hashTokenId(body.token);
    const record    = await (db as any).passwordResetToken?.findUnique({ where: { tokenHash } });

    if (!record || new Date(record.expiresAt) < new Date()) {
      return NextResponse.json({ error: 'Reset link is invalid or has expired.' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);

    await db.$transaction([
      db.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      // Revoke all existing sessions
      db.userSession.updateMany({ where: { userId: record.userId }, data: { revokedAt: new Date() } }),
      (db as any).passwordResetToken?.delete({ where: { tokenHash } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[reset-password] error resetting password:', err);
    return NextResponse.json({ error: 'Failed to reset password. Please try again.' }, { status: 500 });
  }
}
