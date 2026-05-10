import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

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

    // Notification.isRead is the canonical unread flag and is covered by
    // the @@index([userId, isRead, createdAt]) index. readAt is the timestamp
    // the user marked it read; both are written together on PATCH.
    const notifications = await db.notification.findMany({
      where: {
        userId: session.sub,
        ...(unreadOnly ? { isRead: false } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const unreadCount = await db.notification.count({
      where: { userId: session.sub, isRead: false },
    });

    return ok({ notifications, unreadCount });
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'notification', 'write', 'own');

    const body = MarkReadSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const now = new Date();

    if (body.all) {
      await db.notification.updateMany({
        where: { userId: session.sub, isRead: false },
        data:  { isRead: true, readAt: now },
      });
    } else if (body.ids?.length) {
      await db.notification.updateMany({
        where: { id: { in: body.ids }, userId: session.sub },
        data:  { isRead: true, readAt: now },
      });
    }

    const unreadCount = await db.notification.count({
      where: { userId: session.sub, isRead: false },
    });

    return ok({ unreadCount });
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
