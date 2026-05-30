/**
 * BullMQ worker that drains the `intelligence` queue: deterministic
 * business/academic/risk engines plus durable agent runs.
 *
 * Job name selects the handler (see IntelligenceJobName). On failure the
 * handler throws so BullMQ retries with the backoff configured on enqueue.
 */

import { logger } from '@/lib/logger';
import { runBusinessIntelligenceEngine } from '@/lib/intelligence/business-engine';
import { runAcademicIntelligenceEngine } from '@/lib/intelligence/academic-engine';
import { computeStudentRisk } from '@/lib/intelligence/risk-engine';
import { recommendStudentInterventions } from '@/lib/intelligence/intervention-engine';
import { analyzeStandardsMastery } from '@/lib/intelligence/standards-mastery-engine';
import {
  PRODUCTION_READINESS_CHECKS,
  getReadinessByCategory,
  getReadinessScore,
} from '@/lib/system/production-readiness-registry';
import { runAgent } from '@/lib/ai/agent-orchestrator';
import type { AgentKey } from '@/lib/ai/agent-registry';
import {
  INTELLIGENCE_QUEUE_NAME,
  type IntelligenceJobName,
  type IntelligenceJobPayload,
} from '@/lib/jobs/intelligence-queue';

export interface IntelligenceWorker {
  close(): Promise<void>;
}

type IntelligenceJob = { name: IntelligenceJobName; data: IntelligenceJobPayload; id?: string };

async function handle(job: IntelligenceJob): Promise<unknown> {
  switch (job.name) {
    case 'business-intelligence':
      return runBusinessIntelligenceEngine({ schoolId: job.data.schoolId });

    case 'academic-intelligence':
      return runAcademicIntelligenceEngine({
        schoolId: job.data.schoolId,
        studentId: job.data.studentId,
        courseId: job.data.courseId,
      });

    case 'student-risk':
      if (!job.data.studentId) throw new Error('student-risk requires studentId');
      return computeStudentRisk({
        schoolId: job.data.schoolId,
        studentId: job.data.studentId,
        computedBy: job.data.userId,
      });

    case 'agent-run':
      if (!job.data.agentKey || !job.data.userId || !job.data.goal) {
        throw new Error('agent-run requires agentKey, userId, and goal');
      }
      return runAgent({
        agentKey: job.data.agentKey as AgentKey,
        schoolId: job.data.schoolId,
        userId: job.data.userId,
        goal: job.data.goal,
        payload: job.data.payload ?? {},
      });

    case 'intervention-recommendations':
      if (!job.data.studentId) {
        throw new Error('intervention-recommendations requires studentId');
      }
      if (!job.data.userId) {
        throw new Error('intervention-recommendations requires userId');
      }
      return recommendStudentInterventions({
        schoolId: job.data.schoolId,
        studentId: job.data.studentId,
        computedBy: job.data.userId,
      });

    case 'standards-mastery':
      return analyzeStandardsMastery({
        schoolId: job.data.schoolId,
        studentId: job.data.studentId,
        courseId: job.data.courseId,
      });

    case 'production-readiness-scan':
      // Deterministic snapshot of the current readiness registry.
      // Recorded as a job result so historical scores can be tracked
      // by inspecting the BullMQ completed-job stream.
      return {
        scannedAt: new Date().toISOString(),
        summary: getReadinessScore(),
        byCategory: getReadinessByCategory(),
        checks: PRODUCTION_READINESS_CHECKS.map((check) => ({
          key: check.key,
          status: check.status,
          score: check.score,
          maxScore: check.maxScore,
        })),
      };

    default:
      throw new Error(`Unknown intelligence job: ${(job as { name: string }).name}`);
  }
}

export async function startIntelligenceWorker(opts?: {
  concurrency?: number;
}): Promise<IntelligenceWorker> {
  if (!process.env.REDIS_URL) {
    throw new Error('REDIS_URL is required to start the intelligence worker');
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { Worker } = require('bullmq');
  const concurrency = opts?.concurrency ?? Number(process.env.INTELLIGENCE_WORKER_CONCURRENCY ?? 3);

  const worker = new Worker(INTELLIGENCE_QUEUE_NAME, (job: IntelligenceJob) => handle(job), {
    connection: { url: process.env.REDIS_URL },
    concurrency,
  });

  worker.on('failed', (job: IntelligenceJob | undefined, err: Error) => {
    logger.error('intelligence job failed', { jobId: job?.id, name: job?.name, error: err.message });
  });

  worker.on('completed', (job: IntelligenceJob) => {
    logger.info('intelligence job completed', { jobId: job.id, name: job.name });
  });

  logger.info('intelligence worker started', { concurrency });

  return { close: () => worker.close() };
}
