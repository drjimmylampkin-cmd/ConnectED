/**
 * Webhook delivery service.
 *
 * `enqueueForEvent`  — find all webhooks subscribed to (schoolId, event)
 *                      and enqueue a delivery job per webhook.
 * `dispatchWebhook`  — POST a payload to a webhook URL with an HMAC-SHA-256
 *                      signature header. Persists a WebhookDelivery row
 *                      per attempt and updates Webhook.failCount /
 *                      Webhook.lastCalledAt. Used by the BullMQ worker; also
 *                      callable directly when Redis is absent.
 *
 * HMAC signing + verification live in lib/webhooks/signature.ts and are
 * re-exported below for callers that just want the helpers.
 *
 * Webhook.secret is encrypted at rest by the Prisma crypto middleware
 * (lib/crypto/prisma-middleware.ts), so reads return plaintext to this
 * module without any extra decoding here.
 */

import { db } from '@/lib/db';
import { logger } from '@/lib/logger';
import { enqueueWebhook } from '@/lib/jobs/queues';
import {
  signWebhookPayload,
  verifyWebhookSignature,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
} from '@/lib/webhooks/signature';

// Re-export so callers don't need to know about the signature module.
export {
  signWebhookPayload,
  verifyWebhookSignature,
  WEBHOOK_SIGNATURE_HEADER,
  WEBHOOK_TIMESTAMP_HEADER,
};

// Back-compat alias for the original Phase-1 name.
export const signPayload = signWebhookPayload;

export const EVENT_HEADER = 'X-ConnectED-Event';

export interface WebhookPayload {
  event:     string;
  payload:   Record<string, unknown>;
  timestamp: string;
}

export interface DispatchResult {
  webhookId:   string;
  deliveryId?: string;
  url:         string;
  status:      number | null;
  ok:          boolean;
  attempts:    number;
  error?:      string;
}

const FETCH_TIMEOUT_MS = 5_000;
const NEXT_ATTEMPT_DELAY_MS = 5 * 60 * 1000;

/**
 * Deliver one webhook. Writes one WebhookDelivery row per call (status
 * 'delivered' on success, 'failed' on error). Updates Webhook.failCount
 * (reset to 0 on success, incremented on failure).
 *
 * Retry semantics are caller's responsibility:
 *  - From a BullMQ worker, throw on failure so BullMQ retries with backoff.
 *  - From a synchronous route, catch and surface the failure to the caller.
 */
export async function dispatchWebhook(
  webhookId: string,
  event:     string,
  payload:   Record<string, unknown>,
): Promise<DispatchResult> {
  const hook = await db.webhook.findFirst({
    where:  { id: webhookId, isActive: true },
    select: { id: true, url: true, secret: true, events: true, schoolId: true },
  });

  if (!hook) {
    return { webhookId, url: '', status: null, ok: false, attempts: 0, error: 'Webhook not found or inactive' };
  }
  if (!hook.events.includes(event)) {
    return { webhookId, url: hook.url, status: null, ok: false, attempts: 0, error: 'Event not subscribed' };
  }

  const body: WebhookPayload = { event, payload, timestamp: Date.now().toString() };
  const raw  = JSON.stringify(body);

  let signature: string;
  try {
    signature = await signWebhookPayload(hook.secret, raw);
  } catch (err) {
    return {
      webhookId,
      url:      hook.url,
      status:   null,
      ok:       false,
      attempts: 0,
      error:    `HMAC sign failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  // Pre-create the delivery row so a crash mid-fetch still leaves an
  // auditable record. We finalise status + lastStatus after the fetch.
  let deliveryId: string | undefined;
  try {
    const delivery = await db.webhookDelivery.create({
      data: {
        webhookId: hook.id,
        schoolId:  hook.schoolId,
        event,
        payload,
        status:    'pending',
        attempts:  1,
      },
      select: { id: true },
    });
    deliveryId = delivery.id;
  } catch (persistErr) {
    logger.warn('webhook delivery row create failed', {
      webhookId: hook.id,
      error:     persistErr instanceof Error ? persistErr.message : String(persistErr),
    });
  }

  let status: number | null = null;
  let ok = false;
  let error: string | undefined;

  try {
    const res = await fetch(hook.url, {
      method:  'POST',
      headers: {
        'Content-Type':           'application/json',
        [WEBHOOK_SIGNATURE_HEADER]: signature,
        [EVENT_HEADER]:             event,
        [WEBHOOK_TIMESTAMP_HEADER]: body.timestamp,
      },
      body:   raw,
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    status = res.status;
    ok     = res.ok;
    if (!ok) error = `HTTP ${res.status}`;
  } catch (err) {
    error = err instanceof Error ? err.message : String(err);
  }

  // Finalise the delivery row + update Webhook stats.
  try {
    if (deliveryId) {
      await db.webhookDelivery.update({
        where: { id: deliveryId },
        data:  {
          status:        ok ? 'delivered' : 'failed',
          lastStatus:    status,
          lastError:     error ?? null,
          deliveredAt:   ok ? new Date() : null,
          nextAttemptAt: ok ? null : new Date(Date.now() + NEXT_ATTEMPT_DELAY_MS),
        },
      });
    }
    await db.webhook.update({
      where: { id: hook.id },
      data:  {
        lastCalledAt: new Date(),
        failCount:    ok ? 0 : { increment: 1 },
      },
    });
  } catch (persistErr) {
    logger.warn('webhook outcome persistence failed', {
      webhookId: hook.id,
      deliveryId,
      error:     persistErr instanceof Error ? persistErr.message : String(persistErr),
    });
  }

  return { webhookId: hook.id, deliveryId, url: hook.url, status, ok, attempts: 1, error };
}

/**
 * Enqueue a webhook delivery job per subscriber for (schoolId, event).
 * Returns the number of subscribers found.
 */
export async function enqueueForEvent(
  schoolId: string,
  event:    string,
  payload:  Record<string, unknown>,
): Promise<{ enqueued: number }> {
  const hooks = await db.webhook.findMany({
    where:  { schoolId, isActive: true, events: { has: event } },
    select: { id: true },
  });

  await Promise.all(
    (hooks as Array<{ id: string }>).map(h =>
      enqueueWebhook(h.id, event, payload),
    ),
  );

  return { enqueued: hooks.length };
}
