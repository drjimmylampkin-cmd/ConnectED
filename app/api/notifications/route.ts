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

    const notifications = await db.notification.findMany({
      where: {
        userId: session.sub,
        ...(unreadOnly ? { readAt: null } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });

    const unreadCount = await db.notification.count({
      where: { userId: session.sub, readAt: null },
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

    if (body.all) {
      await db.notification.updateMany({
        where: { userId: session.sub, readAt: null },
        data: { readAt: new Date() },
      });
    } else if (body.ids?.length) {
      await db.notification.updateMany({
        where: { id: { in: body.ids }, userId: session.sub },
        data: { readAt: new Date() },
      });
    }

    const unreadCount = await db.notification.count({
      where: { userId: session.sub, readAt: null },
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
