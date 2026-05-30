/**
 * Intelligence/agent job queue.
 *
 * Mirrors the graceful pattern in lib/jobs/queues.ts: when REDIS_URL is unset
 * (dev/tests) enqueue is a no-op mock so callers never crash; in production a
 * real BullMQ queue is used and drained by the worker in
 * lib/jobs/workers/intelligence.worker.ts.
 */

export type IntelligenceJobName =
  | 'business-intelligence'
  | 'academic-intelligence'
  | 'student-risk'
  | 'agent-run'
  | 'intervention-recommendations'
  | 'standards-mastery'
  | 'production-readiness-scan';

export interface IntelligenceJobPayload {
  schoolId: string;
  userId?: string;
  studentId?: string;
  courseId?: string;
  agentKey?: string;
  goal?: string;
  payload?: Record<string, unknown>;
}

export const INTELLIGENCE_QUEUE_NAME = 'intelligence';

interface JobLike {
  id?: string;
  name: string;
  progress: unknown;
  attemptsMade: number;
  failedReason?: string;
  returnvalue: unknown;
  timestamp: number;
  processedOn?: number;
  finishedOn?: number;
  getState(): Promise<string>;
}

interface QueueLike {
  add(name: string, data: unknown, opts?: unknown): Promise<{ id?: string; name: string }>;
  getJob(jobId: string): Promise<JobLike | undefined>;
}

class MockIntelligenceQueue implements QueueLike {
  async add(name: string, data: unknown) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(`[queue:${INTELLIGENCE_QUEUE_NAME}] add "${name}"`, data);
    }
    return { id: crypto.randomUUID(), name };
  }
  async getJob(_jobId: string): Promise<JobLike | undefined> {
    return undefined;
  }
}

let cached: QueueLike | null = null;

export function getIntelligenceQueue(): QueueLike {
  if (!process.env.REDIS_URL) return new MockIntelligenceQueue();
  if (cached) return cached;

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Queue } = require('bullmq');
    cached = new Queue(INTELLIGENCE_QUEUE_NAME, {
      connection: { url: process.env.REDIS_URL },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: 1000,
        removeOnFail: 5000,
      },
    }) as QueueLike;
    return cached;
  } catch {
    return new MockIntelligenceQueue();
  }
}

export async function enqueueIntelligenceJob(
  name: IntelligenceJobName,
  payload: IntelligenceJobPayload,
) {
  return getIntelligenceQueue().add(name, payload);
}
