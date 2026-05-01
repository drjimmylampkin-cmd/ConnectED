export const runtime = 'nodejs';
/**
 * POST /api/push/subscribe    — save VAPID push subscription
 * DELETE /api/push/subscribe  — remove subscription
 *
 * Requires the `web-push` package for actual delivery:
 *   npm install web-push
 *   npx web-push generate-vapid-keys
 * Set VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_EMAIL in your env.
 */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { parseBody } from '@/lib/api/validate';
import { ok, handleError } from '@/lib/api/response';

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

const subscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string(),
    auth:   z.string(),
  }),
});

// In-memory store for dev; production uses DB
const PUSH_SUBSCRIPTIONS = new Map<string, z.infer<typeof subscriptionSchema>>();

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const sub     = await parseBody(req, subscriptionSchema);

    if (isDev()) {
      PUSH_SUBSCRIPTIONS.set(session.sub, sub);
      return ok({ subscribed: true });
    }

    try {
      const { db } = await import('@/lib/db');
      await (db as any).pushSubscription?.upsert({
        where:  { userId: session.sub },
        create: { userId: session.sub, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
        update: { endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
      });
    } catch {
      console.warn('[push] pushSubscription table unavailable — stored in-memory only. Run: npx prisma migrate dev');
      PUSH_SUBSCRIPTIONS.set(session.sub, sub);
    }

    return ok({ subscribed: true });
  });
}

export async function DELETE(_req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    PUSH_SUBSCRIPTIONS.delete(session.sub);

    if (!isDev()) {
      try {
        const { db } = await import('@/lib/db');
        await (db as any).pushSubscription?.deleteMany({ where: { userId: session.sub } });
      } catch { /* non-fatal */ }
    }

    return ok({ unsubscribed: true });
  });
}

/** Internal helper: send a push notification to a user */
export async function sendPushNotification(
  userId: string,
  payload: { title: string; body: string; url?: string },
): Promise<void> {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY) {
    console.debug('[push] VAPID keys not configured — skipping push');
    return;
  }

  // Resolve subscription from DB or in-memory fallback
  let sub = PUSH_SUBSCRIPTIONS.get(userId);
  if (!sub && !isDev()) {
    try {
      const { db } = await import('@/lib/db');
      const record = await (db as any).pushSubscription?.findUnique({ where: { userId } });
      if (record) {
        sub = { endpoint: record.endpoint, keys: { p256dh: record.p256dh, auth: record.auth } };
      }
    } catch { /* non-fatal */ }
  }
  if (!sub) return;

  try {
    const webpush = await import('web-push');
    webpush.default.setVapidDetails(
      `mailto:${process.env.VAPID_EMAIL ?? 'admin@cps.edu'}`,
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY,
    );
    await webpush.default.sendNotification(sub, JSON.stringify(payload));
  } catch (err: unknown) {
    // web-push not installed or send failed — log and continue
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('Cannot find module')) {
      console.warn('[push] web-push package not installed. Run: npm install web-push');
    } else {
      console.error('[push] sendNotification failed:', err);
    }
  }
}
