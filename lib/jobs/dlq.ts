/**
 * DLQ (failed-job) inspection helper.
 *
 * BullMQ doesn't have a true dead-letter queue — jobs that exhaust
 * their retry budget land in the "failed" set on the source queue.
 * This module exposes a thin read-only view over that set so the
 * platform operator can answer "what's failing right now?" without
 * touching Redis directly.
 *
 * When REDIS_URL is unset (dev/tests) we return a structured
 * `redisConfigured: false` response instead of throwing so the route
 * can render cleanly in any environment.
 */

import { logger } from '@/lib/logger';

export type InspectableQueueName =
  | 'intelligence'
  | 'webhooks'
  | 'grading'
  | 'integrations'
  | 'risk'
  | 'notifications';

export const INSPECTABLE_QUEUE_NAMES: ReadonlySet<InspectableQueueName> = new Set([
  'intelligence',
  'webhooks',
  'grading',
  'integrations',
  'risk',
  'notifications',
]);

export interface FailedJobSummary {
  id: string | null;
  name: string;
  failedReason: string | null;
  attemptsMade: number;
  timestamp: number | null;
  finishedOn: number | null;
}

export interface QueueFailuresResult {
  queue: InspectableQueueName;
  redisConfigured: boolean;
  failedCount: number;
  failures: FailedJobSummary[];
  error?: string;
}

interface BullJobLike {
  id?: string;
  name?: string;
  failedReason?: string;
  attemptsMade?: number;
  timestamp?: number;
  finishedOn?: number;
}

interface BullQueueLike {
  getFailedCount(): Promise<number>;
  getFailed(start?: number, end?: number): Promise<BullJobLike[]>;
  close(): Promise<void>;
}

function summarize(job: BullJobLike): FailedJobSummary {
  return {
    id: job.id ?? null,
    name: job.name ?? '<unknown>',
    failedReason: job.failedReason ?? null,
    attemptsMade: job.attemptsMade ?? 0,
    timestamp: job.timestamp ?? null,
    finishedOn: job.finishedOn ?? null,
  };
}

export async function inspectFailedJobs(input: {
  queueName: InspectableQueueName;
  limit?: number;
}): Promise<QueueFailuresResult> {
  const limit = Math.min(Math.max(input.limit ?? 25, 1), 100);

  if (!process.env.REDIS_URL) {
    return {
      queue: input.queueName,
      redisConfigured: false,
      failedCount: 0,
      failures: [],
    };
  }

  let queue: BullQueueLike | null = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Queue } = require('bullmq');
    queue = new Queue(input.queueName, {
      connection: { url: process.env.REDIS_URL },
    }) as BullQueueLike;

    const [failedCount, failures] = await Promise.all([
      queue.getFailedCount(),
      queue.getFailed(0, limit - 1),
    ]);

    return {
      queue: input.queueName,
      redisConfigured: true,
      failedCount,
      failures: failures.map(summarize),
    };
  } catch (err) {
    logger.warn('DLQ inspection failed', {
      queue: input.queueName,
      error: err instanceof Error ? err.message : String(err),
    });
    return {
      queue: input.queueName,
      redisConfigured: true,
      failedCount: 0,
      failures: [],
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (queue) {
      try {
        await queue.close();
      } catch {
        // best-effort close
      }
    }
  }
}
