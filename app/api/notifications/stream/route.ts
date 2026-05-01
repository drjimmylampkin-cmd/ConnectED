export const runtime = 'nodejs';

/**
 * GET /api/notifications/stream
 * Server-Sent Events feed for real-time notifications.
 * Client reconnects automatically on disconnect (SSE spec).
 */
import { type NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { getUnreadNotificationCount, getNotificationsByUser } from '@/lib/data/notifications';

export async function GET(request: NextRequest): Promise<Response> {
  let session;
  try {
    session = await requireSession();
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch { /* client disconnected */ }
      };

      // Send initial state immediately
      send({
        type: 'init',
        unreadCount: getUnreadNotificationCount(session.sub),
        notifications: getNotificationsByUser(session.sub, true).slice(0, 10),
      });

      // Poll every 5 seconds — replace with Redis pub/sub in production
      let lastCount = getUnreadNotificationCount(session.sub);
      const interval = setInterval(() => {
        try {
          const currentCount = getUnreadNotificationCount(session.sub);
          if (currentCount !== lastCount) {
            send({
              type: 'update',
              unreadCount: currentCount,
              notifications: getNotificationsByUser(session.sub, true).slice(0, 10),
            });
            lastCount = currentCount;
          }
          // Keep-alive ping
          send({ type: 'ping', ts: Date.now() });
        } catch {
          clearInterval(interval);
          try { controller.close(); } catch { /* already closed */ }
        }
      }, 5000);

      // Clean up on disconnect
      request.signal.addEventListener('abort', () => {
        clearInterval(interval);
        try { controller.close(); } catch { /* already closed */ }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':  'text/event-stream',
      'Cache-Control': 'no-cache, no-store',
      'Connection':    'keep-alive',
      'X-Accel-Buffering': 'no',   // disable Nginx buffering
    },
  });
}
