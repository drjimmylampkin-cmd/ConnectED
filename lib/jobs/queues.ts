/**
 * BullMQ job queue definitions.
 *
 * Queues:
 *   - analytics   batch-flush analytics events to DB / ClickHouse
 *   - notifications  send email / SMS / push
 *   - grading      AI auto-grader for essay submissions
 *   - risk         nightly risk score re-computation
 *   - webhooks     fan-out webhook deliveries with retry
 *   - sis          SIS import jobs (CSV / API sync)
 *   - integrations long-running provider sync/import/send/action jobs with retry
 *
 * Usage (after Redis is provisioned):
 *   import { getQueue } from '@/lib/jobs/queues';
 *   await getQueue('notifications').add('send-email', { to, subject, body });
 *
 * Until Redis is available, getQueue() returns a mock that no-ops.
 */

export type QueueName =
  | 'analytics'
  | 'notifications'
  | 'grading'
  | 'risk'
  | 'webhooks'
  | 'sis'
  | 'integrations';

export interface JobData {
  analytics:    { events: unknown[] };
  notifications: { type: 'email' | 'sms' | 'push'; to: string; subject?: string; body: string };
  grading:      { submissionId: string; assignmentId: string; rubricId?: string };
  risk:         { schoolId: string; studentIds?: string[] };
  webhooks:     { webhookId: string; event: string; payload: unknown };
  sis:          { schoolId: string; fileKey: string; format: 'csv' | 'api' };
  integrations: { schoolId: string; integrationId: string; type: string; operation: 'sync' | 'import' | 'send' | 'action'; payload?: unknown; actorId?: string | null };
}

// ─── mock queue (no Redis) ���───────────────────────────────────────────────────

class MockQueue {
  private name: QueueName;
  constructor(name: QueueName) { this.name = name; }
  async add(jobName: string, data: unknown, _opts?: unknown) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(`[queue:${this.name}] add "${jobName}"`, data);
    }
    return { id: crypto.randomUUID(), name: jobName };
  }
  async addBulk(jobs: Array<{ name: string; data: unknown; opts?: unknown }>) {
    return Promise.all(jobs.map(j => this.add(j.name, j.data, j.opts)));
  }
}

// ─── real BullMQ queue factory ────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const queueCache = new Map<QueueName, any>();

export function getQueue(name: QueueName): MockQueue {
  if (!process.env.REDIS_URL) {
    return new MockQueue(name);
  }

  if (queueCache.has(name)) return queueCache.get(name)!;

  // Lazy require BullMQ so it doesn't crash when Redis isn't available
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Queue, QueueEvents } = require('bullmq');
    const conn = { url: process.env.REDIS_URL };
    const q    = new Queue(name, { connection: conn });
    queueCache.set(name, q);
    return q;
  } catch {
    return new MockQueue(name);
  }
}

// ─── typed helpers ────────────────────────────────────────────────────────────

export async function enqueueNotification(
  type: 'email' | 'sms' | 'push',
  to: string,
  body: string,
  subject?: string,
) {
  return getQueue('notifications').add('send', { type, to, body, subject });
}

export async function enqueueWebhook(webhookId: string, event: string, payload: unknown) {
  return getQueue('webhooks').add(
    'deliver',
    { webhookId, event, payload },
    {
      attempts: 5,
      backoff:  { type: 'exponential', delay: 2_000 },
      removeOnComplete: { age: 86_400 },                    // keep success records 1 day
      removeOnFail:     { age: 7 * 86_400 },                // keep failures 1 week
    },
  );
}

export async function enqueueAIGrading(submissionId: string, assignmentId: string, rubricId?: string) {
  return getQueue('grading').add('auto-grade', { submissionId, assignmentId, rubricId });
}

export async function enqueueRiskRecompute(schoolId: string, studentIds?: string[]) {
  return getQueue('risk').add('recompute', { schoolId, studentIds });
}


export async function enqueueIntegrationJob(
  operation: 'sync' | 'import' | 'send' | 'action',
  data: JobData['integrations'],
) {
  return getQueue('integrations').add(operation, data, {
    attempts: 5,
    backoff: { type: 'exponential', delay: 30_000 },
    removeOnComplete: { age: 60 * 60 * 24 * 14, count: 1_000 },
    removeOnFail: { age: 60 * 60 * 24 * 30, count: 5_000 },
  });
}
