/** POST /api/auth/forgot-password */
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { loginLimiter, rateLimitResponse, getClientIp } from '@/lib/security/rateLimit';

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const bodySchema = z.object({
  email: z.string().email(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rl = await loginLimiter.check(ip);
  if (!rl.ok) return rateLimitResponse(rl);

  let body: { email: string };
  try {
    const raw = await request.json() as unknown;
    body = bodySchema.parse(raw);
  } catch {
    return NextResponse.json({ error: 'A valid email is required.' }, { status: 400 });
  }

  // Always respond ok to prevent email enumeration
  if (isDev()) {
    console.debug('[forgot-password] dev mode — reset link would be sent to', body.email);
    return NextResponse.json({ ok: true });
  }

  try {
    const { db } = await import('@/lib/db');
    const { randomBytes } = await import('crypto');
    const { hashTokenId } = await import('@/lib/auth/jwt');

    const user = await db.user.findUnique({ where: { email: body.email } });
    if (user) {
      const rawToken   = randomBytes(32).toString('hex');
      const tokenHash  = await hashTokenId(rawToken);
      const expiresAt  = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

      await (db as any).passwordResetToken?.upsert({
        where:  { userId: user.id },
        create: { userId: user.id, tokenHash, expiresAt },
        update: { tokenHash, expiresAt },
      });

      // Enqueue reset email (no-ops gracefully when Redis/email service not configured)
      const { enqueueNotification } = await import('@/lib/jobs/queues');
      const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL ?? 'https://localhost:3000'}/reset-password?token=${rawToken}`;
      await enqueueNotification(
        'email',
        user.email,
        `Hi ${user.firstName},\n\nClick the link below to reset your password (expires in 1 hour):\n\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`,
        'Reset your ConnectED password',
      ).catch(err => console.warn('[forgot-password] email enqueue failed:', err));

      console.info('[forgot-password] reset token generated for user', user.id);
    }
  } catch (err) {
    console.error('[forgot-password] error generating reset token:', err);
    // Still return ok to prevent enumeration
  }

  return NextResponse.json({ ok: true });
}
