/**
 * Webhook delivery service.
 *
 * `enqueueForEvent`  — find all webhooks subscribed to (schoolId, event)
 *                      and enqueue a delivery job per webhook.
 * `dispatchWebhook`  — actually POST a payload to a webhook URL with an
 *                      HMAC-SHA-256 signature header. Used by the BullMQ
 *                      worker; also callable directly when Redis is absent.
 * `signPayload`      — pure helper exported for tests and route handlers.
 *
 * Webhook.secret is encrypted at rest by the Prisma crypto middleware
 * (lib/crypto/prisma-middleware.ts), so reads return plaintext to this
 * module without any extra decoding here.
 */

import { db } from '@/lib/db';
import type { Prisma } from '@prisma/client';
import { logger } from '@/lib/logger';
import { enqueueWebhook } from '@/lib/jobs/queues';

export const SIGNATURE_HEADER = 'X-ConnectED-Signature';
export const EVENT_HEADER     = 'X-ConnectED-Event';
export const TIMESTAMP_HEADER = 'X-ConnectED-Timestamp';

export interface WebhookPayload {
  event:     string;
  payload:   Record<string, unknown>;
  timestamp: string;
}

export async function signPayload(secret: string, body: string): Promise<string> {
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

export interface DispatchResult {
  webhookId: string;
  url:       string;
  status:    number | null;
  ok:        boolean;
  error?:    string;
}

const FETCH_TIMEOUT_MS = 5_000;

/**
 * Deliver one webhook. Caller decides retry semantics:
 *  - From a BullMQ worker, throw on failure so BullMQ retries with backoff.
 *  - From a synchronous route, catch and surface the failure to the caller.
 */
export async function dispatchWebhook(
  webhookId: string,
  event:     string,
  payload:   Record<string, unknown>,
): Promise<DispatchResult> {
  const hook = await db.webhook.findFirst({
    where: { id: webhookId, isActive: true },
    select: { id: true, url: true, secret: true, events: true, schoolId: true },
  });

  if (!hook) {
    return { webhookId, url: '', status: null, ok: false, error: 'Webhook not found or inactive' };
  }
  if (!hook.events.includes(event)) {
    return { webhookId, url: hook.url, status: null, ok: false, error: 'Event not subscribed' };
  }

  // Persist a WebhookDelivery row per attempt so operators can audit
  // every delivery outcome. We create the row before the fetch (status
  // 'pending') and update it with the outcome after; persistence
  // failures are logged but never block the dispatch itself.
  let deliveryId: string | null = null;
  try {
    const delivery = await db.webhookDelivery.create({
      data: {
        webhookId: hook.id,
        schoolId: hook.schoolId,
        event,
        payload: payload as Prisma.InputJsonValue,
        status: 'pending',
        attempts: 1,
      },
      select: { id: true },
    });
    deliveryId = delivery.id;
  } catch (persistErr) {
    logger.warn('WebhookDelivery row creation failed', {
      webhookId: hook.id,
      event,
      error: persistErr instanceof Error ? persistErr.message : String(persistErr),
    });
  }

  const body: WebhookPayload = { event, payload, timestamp: Date.now().toString() };
  const raw  = JSON.stringify(body);

  let signature: string;
  try {
    signature = await signPayload(hook.secret, raw);
  } catch (err) {
    const error = `HMAC sign failed: ${err instanceof Error ? err.message : String(err)}`;
    if (deliveryId) {
      try {
        await db.webhookDelivery.update({
          where: { id: deliveryId },
          data: { status: 'failed', lastError: error },
        });
      } catch {
        // already-logged in the create branch path; swallow here
      }
    }
    return {
      webhookId,
      url:    hook.url,
      status: null,
      ok:     false,
      error,
    };
  }

  let status: number | null = null;
  let ok = false;
  let error: string | undefined;

  try {
    const res = await fetch(hook.url, {
      method:  'POST',
      headers: {
        'Content-Type':    'application/json',
        [SIGNATURE_HEADER]: signature,
        [EVENT_HEADER]:     event,
        [TIMESTAMP_HEADER]: body.timestamp,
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

  // Record outcome on the Webhook row. lastCalledAt always advances; failCount
  // increments on failure and resets on success so operators can tell whether
  // a hook is currently healthy.
  try {
    if (ok) {
      await db.webhook.update({
        where: { id: hook.id },
        data:  { lastCalledAt: new Date(), failCount: 0 },
      });
    } else {
      await db.webhook.update({
        where: { id: hook.id },
        data:  { lastCalledAt: new Date(), failCount: { increment: 1 } },
      });
    }
  } catch (persistErr) {
    logger.warn('Webhook outcome persistence failed', {
      webhookId: hook.id,
      error:     persistErr instanceof Error ? persistErr.message : String(persistErr),
    });
  }

  // Finalize the WebhookDelivery row with the attempt's outcome.
  if (deliveryId) {
    try {
      await db.webhookDelivery.update({
        where: { id: deliveryId },
        data: {
          status: ok ? 'delivered' : 'failed',
          lastStatus: status,
          lastError: ok ? null : (error ?? null),
          deliveredAt: ok ? new Date() : null,
        },
      });
    } catch (persistErr) {
      logger.warn('WebhookDelivery outcome persistence failed', {
        webhookId: hook.id,
        deliveryId,
        error: persistErr instanceof Error ? persistErr.message : String(persistErr),
      });
    }
  }

  return { webhookId: hook.id, url: hook.url, status, ok, error };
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
    where: { schoolId, isActive: true, events: { has: event } },
    select: { id: true },
  });

  await Promise.all(
    (hooks as Array<{ id: string }>).map(h =>
      enqueueWebhook(h.id, event, payload),
    ),
  );

  return { enqueued: hooks.length };
}
