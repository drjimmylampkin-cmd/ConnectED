/**
 * POST /api/webhooks/dispatch
 *
 * Internal endpoint — called by other server code (or directly by an admin
 * tool) to fan out a webhook event to all subscribed webhooks for a school.
 *
 * Behaviour depends on REDIS_URL:
 *   - REDIS_URL set     → enqueues a job per webhook on the `webhooks`
 *                         BullMQ queue. The worker (lib/jobs/worker.ts)
 *                         performs HMAC-SHA-256 signing, retries with
 *                         exponential backoff, and updates Webhook.failCount.
 *   - REDIS_URL unset   → falls back to in-request synchronous fan-out via
 *                         dispatchWebhook(). Useful in dev / preview but
 *                         offers no retries.
 *
 * Guards: requires X-Internal-Secret matching INTERNAL_WEBHOOK_SECRET in
 * production. Off in dev for ergonomics.
 * Internal endpoint — called by job processors to fan out a webhook event
 * to all registered webhook URLs for the school.
 */

export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { handleError, badRequest, unauthorized, ok } from '@/lib/api/response';
import { db } from '@/lib/db';
import { dispatchWebhook, enqueueForEvent } from '@/lib/webhooks';
import { signWebhookPayload, WEBHOOK_SIGNATURE_HEADER, WEBHOOK_TIMESTAMP_HEADER } from '@/lib/webhooks/signature';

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
      internalSecret !== process.env.INTERNAL_WEBHOOK_SECRET
    ) {
async function deliverWithRetry(hook: { id: string; url: string; secret: string }, event: string, rawPayload: string, timestamp: string) {
  const signature = await signWebhookPayload(hook.secret, rawPayload);
  let lastStatus: number | null = null;
  let lastError: string | null = null;

  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(hook.url, {
        method:  'POST',
        headers: {
          'Content-Type':              'application/json',
          [WEBHOOK_SIGNATURE_HEADER]:  signature,
          'X-ConnectED-Event':         event,
          [WEBHOOK_TIMESTAMP_HEADER]:  timestamp,
        },
        body: rawPayload,
        signal: AbortSignal.timeout(5000),
      });
      lastStatus = res.status;
      if (res.ok) return { ok: true, attempts: attempt, lastStatus, lastError: null };
      lastError = `HTTP ${res.status}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }

    if (attempt < 3) await new Promise((resolve) => setTimeout(resolve, 100 * 2 ** (attempt - 1)));
  }

  return { ok: false, attempts: 3, lastStatus, lastError };
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const internalSecret = request.headers.get('x-internal-secret');
    if (process.env.NODE_ENV === 'production' && (!process.env.INTERNAL_WEBHOOK_SECRET || internalSecret !== process.env.INTERNAL_WEBHOOK_SECRET)) {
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
    const { db } = await import('@/lib/db');
    const hooks = await db.webhook.findMany({
      where: { schoolId: body.schoolId, isActive: true, events: { has: body.event } },
      select: { id: true, url: true, secret: true },
    });

    // Synchronous fallback — used only when REDIS_URL is unset.
    const hooks = await db.webhook.findMany({
      where: {
        schoolId: body.schoolId,
        isActive: true,
        events:   { has: body.event },
      },
      select: { id: true },
    });

    const results = await Promise.allSettled(
      (hooks as Array<{ id: string }>).map(h =>
        dispatchWebhook(h.id, body.event, body.payload),
      ),
    );

    return ok({
      mode: 'sync',
      dispatched: hooks.length,
      results: results.map((r, i) =>
        r.status === 'fulfilled'
          ? r.value
          : { webhookId: hooks[i].id, ok: false, status: null, url: '', error: String((r as PromiseRejectedResult).reason) },
      ),
    });
    const results = await Promise.all(
      hooks.map(async (hook) => {
        const delivery = await db.webhookDelivery.create({
          data: {
            webhookId: hook.id,
            schoolId: body.schoolId,
            event: body.event,
            payload: body.payload,
            status: 'pending',
          },
        });

        const result = await deliverWithRetry(hook, body.event, rawPayload, timestamp);
        const update = {
          attempts: result.attempts,
          lastStatus: result.lastStatus,
          lastError: result.lastError,
          status: result.ok ? 'delivered' : 'failed',
          deliveredAt: result.ok ? new Date() : null,
          nextAttemptAt: result.ok ? null : new Date(Date.now() + 5 * 60 * 1000),
        };

        await db.$transaction([
          db.webhookDelivery.update({ where: { id: delivery.id }, data: update }),
          db.webhook.update({
            where: { id: hook.id },
            data: { lastCalledAt: new Date(), failCount: result.ok ? 0 : { increment: 1 } },
          }),
        ]);

        return { hookId: hook.id, deliveryId: delivery.id, ...result };
      }),
    );

    return ok({ dispatched: hooks.length, results });
  });
}
