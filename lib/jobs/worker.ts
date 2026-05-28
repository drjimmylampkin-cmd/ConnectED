/**
 * Worker process entrypoint.
 *
 * Spawns BullMQ workers for every queue ConnectED uses. Designed to run as
 * a separate process from the Next.js server, e.g. in a sidecar container
 * or a dedicated k8s Deployment. Start with:
 *
 *   npm run worker
 *
 * Requires REDIS_URL to be set. Logs to the same NDJSON pino-shape stream
 * the app uses, so the same log aggregation rules apply.
 */

import '@/lib/env';                 // validate env vars before anything else
import { logger } from '@/lib/logger';
import { startWebhookWorker, type WebhookWorker } from '@/lib/jobs/workers/webhook.worker';
import { startIntelligenceWorker, type IntelligenceWorker } from '@/lib/jobs/workers/intelligence.worker';

interface WorkerHandle {
  close(): Promise<void>;
}

async function main() {
  if (!process.env.REDIS_URL) {
    logger.error('REDIS_URL is not set; the worker requires Redis to run.');
    process.exit(1);
  }

  const handles: WorkerHandle[] = [];

  try {
    const webhookWorker: WebhookWorker = await startWebhookWorker({
      concurrency: parseInt(process.env.WEBHOOK_WORKER_CONCURRENCY ?? '5', 10),
    });
    handles.push(webhookWorker);

    const intelligenceWorker: IntelligenceWorker = await startIntelligenceWorker({
      concurrency: parseInt(process.env.INTELLIGENCE_WORKER_CONCURRENCY ?? '3', 10),
    });
    handles.push(intelligenceWorker);
  } catch (err) {
    logger.error('failed to start worker process', {
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  }

  logger.info('connected workers running', { count: handles.length });

  // Graceful shutdown — SIGTERM lets BullMQ finish in-flight jobs.
  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info('worker shutdown requested', { signal });
    await Promise.allSettled(handles.map(h => h.close()));
    logger.info('worker shutdown complete');
    process.exit(0);
  };
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT',  () => void shutdown('SIGINT'));
}

main().catch(err => {
  logger.error('worker bootstrap failed', {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
