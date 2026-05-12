/**
 * POST /api/webhooks/dispatch
 *
 * Internal endpoint — called by other server code (or directly by an admin
 * tool) to fan out a webhook event to all subscribed webhooks for a school.
 *
 * Behaviour depends on REDIS_URL:
 *   - REDIS_URL set     → enqueues a job per webhook on the `webhooks`
 *                         BullMQ queue. The worker (lib/jobs/worker.ts)
 *                         calls dispatchWebhook for each job; retries with
 *                         exponential backoff are handled by BullMQ.
 *   - REDIS_URL unset   → falls back to in-request synchronous fan-out via
 *                         dispatchWebhook(). Every attempt is persisted to
 *                         WebhookDelivery either way; the difference is
 *                         only whether retries are scheduled.
 *
 * Guards: requires X-Internal-Secret matching INTERNAL_WEBHOOK_SECRET in
 * production. Off in dev for ergonomics.
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { handleError, badRequest, unauthorized, ok } from '@/lib/api/response';
import { db } from '@/lib/db';
import { dispatchWebhook, enqueueForEvent } from '@/lib/webhooks';

const bodySchema = z.object({
  schoolId: z.string().uuid(),
  event:    z.string().min(1).max(128),
  payload:  z.record(z.unknown()),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const internalSecret = request.headers.get('x-internal-secret');
    if (
      process.env.NODE_ENV === 'production' &&
      (!process.env.INTERNAL_WEBHOOK_SECRET ||
       internalSecret !== process.env.INTERNAL_WEBHOOK_SECRET)
    ) {
      return unauthorized('Invalid internal secret');
    }

    let body;
    try {
      body = bodySchema.parse(await request.json());
    } catch {
      return badRequest('Invalid request body');
    }

    if (process.env.REDIS_URL) {
      const { enqueued } = await enqueueForEvent(body.schoolId, body.event, body.payload);
      return ok({ mode: 'queued', enqueued });
    }

    // Synchronous fan-out fallback — used only when REDIS_URL is unset.
    // dispatchWebhook persists a WebhookDelivery row and updates the
    // Webhook stats internally; we just collect results for the response.
    const hooks = await db.webhook.findMany({
      where: {
        schoolId: body.schoolId,
        isActive: true,
        events:   { has: body.event },
      },
      select: { id: true },
    });

    const results = await Promise.all(
      (hooks as Array<{ id: string }>).map(h =>
        dispatchWebhook(h.id, body.event, body.payload),
      ),
    );

    return ok({ mode: 'sync', dispatched: hooks.length, results });
  });
}
