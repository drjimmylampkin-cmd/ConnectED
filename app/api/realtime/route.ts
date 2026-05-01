export const runtime = 'nodejs';

/**
 * GET /api/realtime  — SSE broadcast channel for presence, typing indicators,
 *                      and live content updates.
 *
 * Events emitted:
 *   init        → initial presence snapshot
 *   presence    → user joined/left a room
 *   typing      → user started/stopped typing in a thread
 *   content     → a content item was updated
 *   ping        → keep-alive heartbeat (every 10 s)
 *
 * POST /api/realtime  — Publish an event to the broadcast channel.
 *   Body: { type, room, payload }
 *   Requires teacher/admin role for non-user-scoped events.
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can } from '@/lib/rbac/check';
import { ok, badRequest, forbidden, handleError } from '@/lib/api/response';

// ─── In-process event store (dev only — replace with Redis in prod) ───────────

interface RealtimeEvent {
  type:    string;
  room:    string;
  payload: Record<string, unknown>;
  ts:      number;
}

const RECENT_EVENTS: RealtimeEvent[] = [];
const MAX_HISTORY = 100;

function publishEvent(event: RealtimeEvent) {
  RECENT_EVENTS.push(event);
  if (RECENT_EVENTS.length > MAX_HISTORY) RECENT_EVENTS.shift();
}

// ─── SSE stream ──────────────────────────────────────────────────────────────

export async function GET(request: NextRequest): Promise<Response> {
  let session;
  try { session = await requireSession(); } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const room    = request.nextUrl.searchParams.get('room') ?? 'global';
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch { /* client disconnected */ }
      };

      // Send initial presence snapshot
      send({ type: 'init', room, userId: session.sub, ts: Date.now() });

      // Broadcast join event
      publishEvent({ type: 'presence', room, payload: { userId: session.sub, action: 'join' }, ts: Date.now() });

      let lastEventTs = Date.now();

      const interval = setInterval(() => {
        try {
          // Flush any new events for this room
          const newEvents = RECENT_EVENTS.filter(e => e.ts > lastEventTs && (e.room === room || e.room === 'global'));
          for (const ev of newEvents) {
            send({ type: ev.type, room: ev.room, payload: ev.payload, ts: ev.ts });
          }
          if (newEvents.length > 0) lastEventTs = newEvents[newEvents.length - 1].ts;

          // Keep-alive ping
          send({ type: 'ping', ts: Date.now() });
        } catch {
          clearInterval(interval);
          try { controller.close(); } catch { /* already closed */ }
        }
      }, 10_000);

      request.signal.addEventListener('abort', () => {
        publishEvent({ type: 'presence', room, payload: { userId: session.sub, action: 'leave' }, ts: Date.now() });
        clearInterval(interval);
        try { controller.close(); } catch { /* already closed */ }
      });
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache, no-store',
      'Connection':        'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}

// ─── Publish endpoint ─────────────────────────────────────────────────────────

const publishSchema = z.object({
  type:    z.enum(['presence', 'typing', 'content', 'announcement']),
  room:    z.string().min(1).max(200),
  payload: z.record(z.unknown()),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();

    let body: unknown;
    try { body = await request.json(); } catch { return badRequest('Invalid JSON'); }

    const parsed = publishSchema.safeParse(body);
    if (!parsed.success) return badRequest(parsed.error.issues[0].message);

    const { type, room, payload } = parsed.data;

    // Only teachers/admins can publish content or announcement events
    if ((type === 'content' || type === 'announcement') && !can(session, 'course', 'update', 'school')) {
      return forbidden('Only teachers and admins can publish content events');
    }

    publishEvent({ type, room, payload: { ...payload, publishedBy: session.sub }, ts: Date.now() });

    return ok({ published: true, type, room });
  });
}
