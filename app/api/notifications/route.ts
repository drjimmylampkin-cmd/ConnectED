import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';

export const runtime = 'nodejs';

const MarkReadSchema = z.object({
  ids: z.array(z.string().uuid()).optional(),
  all: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'notification', 'read', 'own');

    const { searchParams } = new URL(req.url);
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    const limit = Math.min(Number(searchParams.get('limit') ?? '30'), 100);

    const { db } = await import('@/lib/db');

    const notifications = await db.notification.findMany({
      where: {
        userId: session.userId,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const unreadCount = await db.notification.count({
      where: { userId: session.userId, readAt: null },
    });

    return ok({ notifications, unreadCount });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'notification', 'write', 'own');

    const body = MarkReadSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    if (body.all) {
      await db.notification.updateMany({
        where: { userId: session.userId, readAt: null },
        data: { readAt: new Date() },
      });
    } else if (body.ids?.length) {
      await db.notification.updateMany({
        where: { id: { in: body.ids }, userId: session.userId },
        data: { readAt: new Date() },
      });
    }

    const unreadCount = await db.notification.count({
      where: { userId: session.userId, readAt: null },
    });

    return ok({ unreadCount });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
