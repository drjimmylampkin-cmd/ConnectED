/**
 * POST /api/webhooks/dispatch
 *
 * Internal endpoint — called by job processors to fan out a webhook event
 * to all registered webhook URLs for the school.
 *
 * Generates an HMAC-SHA-256 signature header (X-ConnectED-Signature) so
 * consumers can verify authenticity.
 *
 * In production this runs inside a BullMQ worker, NOT as a public endpoint.
 * Guard with an internal secret header.
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { handleError, badRequest, unauthorized, ok } from '@/lib/api/response';

const bodySchema = z.object({
  schoolId: z.string().uuid(),
  event:    z.string().min(1).max(128),
  payload:  z.record(z.unknown()),
});

// In-memory webhook registry (replace with DB query in production)
const WEBHOOKS = [
  {
    id:      '00000000-0000-0000-0000-000000000091',
    schoolId:'00000000-0000-0000-0000-000000000099',
    url:     'https://webhook.site/placeholder',
    events:  ['submission.graded', 'enrollment.created'],
    secret:  'whsec_demo1234567890',
    isActive: true,
  },
];

async function hmacSign(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body));
  return 'sha256=' + Buffer.from(sig).toString('hex');
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    // Internal secret guard
    const internalSecret = request.headers.get('x-internal-secret');
    if (internalSecret !== process.env.INTERNAL_WEBHOOK_SECRET && process.env.NODE_ENV === 'production') {
      return unauthorized('Invalid internal secret');
    }

    let body;
    try {
      body = bodySchema.parse(await request.json());
    } catch {
      return badRequest('Invalid request body');
    }

    const hooks = WEBHOOKS.filter(
      h => h.schoolId === body.schoolId && h.isActive && h.events.includes(body.event),
    );

    const timestamp = Date.now().toString();
    const rawPayload = JSON.stringify({ event: body.event, payload: body.payload, timestamp });

    const results = await Promise.allSettled(
      hooks.map(async hook => {
        const signature = await hmacSign(hook.secret, rawPayload);
        const res = await fetch(hook.url, {
          method:  'POST',
          headers: {
            'Content-Type':           'application/json',
            'X-ConnectED-Signature':  signature,
            'X-ConnectED-Event':      body.event,
            'X-ConnectED-Timestamp':  timestamp,
          },
          body: rawPayload,
          signal: AbortSignal.timeout(5000),
        });
        return { hookId: hook.id, status: res.status, ok: res.ok };
      }),
    );

    return ok({
      dispatched: hooks.length,
      results: results.map((r, i) =>
        r.status === 'fulfilled' ? r.value : { hookId: hooks[i].id, error: String((r as PromiseRejectedResult).reason) },
      ),
    });
  });
}
