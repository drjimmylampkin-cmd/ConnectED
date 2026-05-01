/** GET /api/notifications  PATCH /api/notifications (mark read) */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { getNotificationsByUser, markNotificationRead, markAllRead, getUnreadNotificationCount } from '@/lib/data/notifications';

const patchSchema = z.object({
  id:      z.string().optional(),
  markAll: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const url     = new URL(req.url);
    const unreadOnly = url.searchParams.get('unread') === 'true';
    const notifications = getNotificationsByUser(session.sub, unreadOnly);
    const unreadCount   = getUnreadNotificationCount(session.sub);
    return ok({ notifications, unreadCount, total: notifications.length });
  });
}

export async function PATCH(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const body = await parseBody(req, patchSchema);
    if (body.markAll) {
      markAllRead(session.sub);
    } else if (body.id) {
      markNotificationRead(body.id, session.sub);
    }
    return ok({ unreadCount: getUnreadNotificationCount(session.sub) });
  });
}

export async function DELETE(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const url     = new URL(req.url);
    const id      = url.searchParams.get('id');

    if (!id) {
      // Delete all notifications for this user
      const { NOTIFICATIONS } = await import('@/lib/data/notifications');
      const before = NOTIFICATIONS.length;
      const idxs   = NOTIFICATIONS.reduce<number[]>((acc, n, i) => (n.userId === session.sub ? [...acc, i] : acc), []);
      for (let i = idxs.length - 1; i >= 0; i--) NOTIFICATIONS.splice(idxs[i], 1);
      return ok({ deleted: before - NOTIFICATIONS.length });
    }

    const { NOTIFICATIONS } = await import('@/lib/data/notifications');
    const idx = NOTIFICATIONS.findIndex(n => n.id === id && n.userId === session.sub);
    if (idx === -1) { const { notFound } = await import('@/lib/api/response'); return notFound('Notification'); }
    NOTIFICATIONS.splice(idx, 1);
    return ok({ deleted: true, id });
  });
}
