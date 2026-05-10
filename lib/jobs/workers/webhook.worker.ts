/**
 * BullMQ worker that processes webhook delivery jobs from the `webhooks` queue.
 *
 * Job shape: { webhookId, event, payload } — see lib/jobs/queues.ts.
 *
 * On failure the worker throws so BullMQ retries with the exponential backoff
 * configured on `enqueueWebhook`. Each attempt updates Webhook.failCount /
 * Webhook.lastCalledAt via dispatchWebhook so operators can see hook health
 * directly in the database.
 */

import { logger } from '@/lib/logger';
import { dispatchWebhook } from '@/lib/webhooks';

interface WebhookJobData {
  webhookId: string;
  event:     string;
  payload:   Record<string, unknown>;
}

export interface WebhookWorker {
  close(): Promise<void>;
}

/**
 * Start the webhook worker. Returns a handle so the caller can shut it down.
 * Throws if REDIS_URL is unset or the bullmq dependency is missing.
 */
export async function startWebhookWorker(opts?: {
  concurrency?: number;
}): Promise<WebhookWorker> {
  if (!process.env.REDIS_URL) {
    throw new Error('REDIS_URL is required to start the webhook worker');
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Worker } = require('bullmq');

  const worker = new Worker(
    'webhooks',
    async (job: { data: WebhookJobData; id?: string; attemptsMade: number }) => {
      const { webhookId, event, payload } = job.data;
      const result = await dispatchWebhook(webhookId, event, payload);
      if (!result.ok) {
        // Throwing tells BullMQ to count an attempt and retry with backoff
        // until the configured `attempts` count is reached.
        throw new Error(
          `webhook ${webhookId} delivery failed: ${result.error ?? `status ${result.status}`}`,
        );
      }
      return result;
    },
    {
      connection:  { url: process.env.REDIS_URL },
      concurrency: opts?.concurrency ?? 5,
    },
  );

  worker.on('failed', (job: { id?: string; attemptsMade: number; data: WebhookJobData } | undefined, err: Error) => {
    logger.error('webhook job failed', {
      jobId:    job?.id,
      attempts: job?.attemptsMade,
      webhookId: job?.data.webhookId,
      event:    job?.data.event,
      error:    err.message,
    });
  });

  worker.on('completed', (job: { id?: string; data: WebhookJobData }) => {
    logger.info('webhook delivered', { jobId: job.id, webhookId: job.data.webhookId, event: job.data.event });
  });

  logger.info('webhook worker started', { concurrency: opts?.concurrency ?? 5 });

  return {
    close: () => worker.close(),
  };
}
