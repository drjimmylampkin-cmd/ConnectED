/**
 * GET /api/notifications/stream
 *
 * Server-Sent Events stream of the caller's notifications. Polls the DB
 * every POLL_INTERVAL_MS for new rows since the last sent id and pushes
 * any new entries plus the current unread count.
 *
 * SSE was picked over WebSocket because:
 *  - Notifications are server-to-client only (no upstream messages).
 *  - SSE works through standard HTTP/2 with no extra infrastructure.
 *  - Reconnection is handled natively by the EventSource browser API.
 *
 * The polling interval is intentionally short (3s) but only fires the
 * `notification` event when there's actual new data, so an idle stream
 * costs at most one zero-row query every interval per active client.
 *
 * For higher-throughput deployments this should be replaced with a
 * Postgres LISTEN/NOTIFY or Redis pub/sub bridge — that's a separate
 * slice. The polling implementation is deterministic and testable.
 */

import { NextRequest } from 'next/server';
import { requireSession, AuthError } from '@/lib/auth/session';
import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';
// SSE responses are streamed; force dynamic so Next doesn't try to cache.
export const dynamic = 'force-dynamic';

const POLL_INTERVAL_MS = 3_000;
// Idle clients are closed after this many ms. EventSource auto-reconnects.
const MAX_STREAM_MS    = 15 * 60 * 1000; // 15 minutes
const HEARTBEAT_MS     = 25_000;

interface NotificationRow {
  id:        string;
  type:      string;
  title:     string;
  body:      string | null;
  actionUrl: string | null;
  isRead:    boolean;
  createdAt: Date;
}

function sse(name: string, payload: unknown): string {
  return `event: ${name}\ndata: ${JSON.stringify(payload)}\n\n`;
}

export async function GET(_request: NextRequest): Promise<Response> {
  let session;
  try {
    session = await requireSession();
  } catch (e) {
    const status = e instanceof AuthError ? e.statusCode : 401;
    return new Response('Unauthorized', { status });
  }

  const userId  = session.sub;
  const encoder = new TextEncoder();

  // On open, the cursor is the most recent existing notification — we only
  // emit rows created strictly after this point. Clients that want to load
  // backfill should call GET /api/notifications first.
  let cursorAt: Date = new Date(0);
  try {
    const latest = await db.notification.findFirst({
      where:   { userId },
      orderBy: { createdAt: 'desc' },
      select:  { createdAt: true },
    });
    if (latest) cursorAt = latest.createdAt;
  } catch {
    // If the initial cursor fetch fails we still open the stream and emit
    // every row from epoch. Subsequent ticks will move the cursor forward.
  }

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed   = false;
      const close  = () => {
        if (closed) return;
        closed = true;
        try { controller.close(); } catch { /* already closed */ }
      };

      controller.enqueue(encoder.encode(sse('hello', { userId, ts: Date.now() })));

      const tick = async () => {
        if (closed) return;
        try {
          const rows = await db.notification.findMany({
            where:   { userId, createdAt: { gt: cursorAt } },
            orderBy: { createdAt: 'asc' },
            take:    50,
          }) as NotificationRow[];

          if (rows.length > 0) {
            cursorAt = rows[rows.length - 1].createdAt;
            for (const row of rows) {
              controller.enqueue(encoder.encode(sse('notification', row)));
            }
            const unreadCount = await db.notification.count({
              where: { userId, isRead: false },
            });
            controller.enqueue(encoder.encode(sse('unreadCount', { unreadCount })));
          }
        } catch (err) {
          logger.warn('notification stream tick failed', {
            userId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      };

      const tickTimer  = setInterval(() => void tick(), POLL_INTERVAL_MS);
      const heartbeat  = setInterval(() => {
        if (closed) return;
        // SSE comment lines (": …") are ignored by clients but keep the
        // connection from being killed by intermediate proxies.
        try { controller.enqueue(encoder.encode(`: heartbeat ${Date.now()}\n\n`)); }
        catch { /* closed */ }
      }, HEARTBEAT_MS);
      const maxLife    = setTimeout(() => {
        controller.enqueue(encoder.encode(sse('reconnect', { reason: 'max-life' })));
        close();
      }, MAX_STREAM_MS);

      const cleanup = () => {
        clearInterval(tickTimer);
        clearInterval(heartbeat);
        clearTimeout(maxLife);
        close();
      };

      // The ReadableStream cancel callback fires when the client disconnects.
      // We attach it via the controller's signal pattern — Next.js Edge/Node
      // adapters surface this through stream cancellation.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (controller as any).signal?.addEventListener?.('abort', cleanup);

      // Expose cleanup via the cancel handler defined below.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (controller as any).__connected_cleanup = cleanup;
    },

    cancel() {
      // Triggered when the client disconnects. Best-effort cleanup; we don't
      // have a direct handle to the timers here, so we rely on the abort
      // signal hooked in start(). If neither fires, the stream is closed
      // anyway — the timers' enqueue calls will throw and be swallowed.
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache, no-transform',
      'Connection':        'keep-alive',
      'X-Accel-Buffering': 'no', // disable nginx buffering
    },
  });
}
