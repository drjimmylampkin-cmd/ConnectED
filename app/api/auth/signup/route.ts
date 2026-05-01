/** POST /api/auth/signup */
export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { loginLimiter, rateLimitResponse, getClientIp } from '@/lib/security/rateLimit';
import { BCRYPT_ROUNDS } from '@/lib/auth/constants';

function isDev() {
  return process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
}

const bodySchema = z.object({
  firstName:  z.string().min(1).max(64),
  lastName:   z.string().min(1).max(64),
  email:      z.string().email().max(256),
  password:   z.string().min(8).max(128),
  role:       z.enum(['student', 'teacher', 'parent']),
  schoolCode: z.string().min(1).max(32),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request);
  const rl = await loginLimiter.check(ip);
  if (!rl.ok) return rateLimitResponse(rl);

  let body: z.infer<typeof bodySchema>;
  try {
    const raw = await request.json() as unknown;
    body = bodySchema.parse(raw);
  } catch {
    return NextResponse.json({ error: 'All fields are required. Password must be at least 8 characters.' }, { status: 400 });
  }

  if (isDev()) {
    console.debug('[signup] dev mode — registration disabled, use demo accounts');
    return NextResponse.json({ error: 'Self-registration is disabled in demo mode. Use the demo accounts on the login page.' }, { status: 403 });
  }

  try {
    const { db }     = await import('@/lib/db');
    const bcrypt     = await import('bcryptjs');

    // Verify school code
    const school = await db.school.findFirst({ where: { code: body.schoolCode } });
    if (!school) {
      return NextResponse.json({ error: 'Invalid school code. Contact your administrator.' }, { status: 400 });
    }

    // Check email uniqueness
    const existing = await db.user.findUnique({ where: { email: body.email } });
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(body.password, BCRYPT_ROUNDS);

    await db.$transaction(async tx => {
      const user = await tx.user.create({
        data: {
          email:        body.email,
          firstName:    body.firstName,
          lastName:     body.lastName,
          passwordHash,
          isActive:     true,
          locale:       'en',
          timezone:     'America/Chicago',
        },
      });

      await (tx as any).schoolUser?.create({
        data: { userId: user.id, schoolId: school.id },
      });

      const roleRecord = await tx.role.findFirst({ where: { name: body.role } });
      if (roleRecord) {
        await (tx as any).userRole?.create({
          data: { userId: user.id, roleId: roleRecord.id, schoolId: school.id },
        });
      }
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[signup] error creating account:', err);
    return NextResponse.json({ error: 'Failed to create account. Please try again.' }, { status: 500 });
  }
}
