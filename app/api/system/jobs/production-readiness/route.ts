/**
 * POST /api/system/jobs/production-readiness
 *
 * Enqueue an asynchronous production-readiness scan onto the existing
 * intelligence queue. The worker (`lib/jobs/workers/intelligence.worker.ts`)
 * handles the `production-readiness-scan` job by snapshotting the
 * current readiness registry; the result is recorded on the BullMQ
 * completed-job stream so historical scores can be inspected.
 *
 * This route does NOT introduce a new queue or worker path — it reuses
 * the canonical intelligence queue so a single worker process drains
 * all background work.
 */

import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { enqueueIntelligenceJob } from '@/lib/jobs/intelligence-queue';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.jobs.production_readiness',
      rateLimitMax: 10,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const job = await enqueueIntelligenceJob('production-readiness-scan', {
      schoolId: guarded.ctx.schoolId,
      userId: guarded.ctx.session.sub,
      payload: {
        requestedAt: new Date().toISOString(),
      },
    });

    return ok({
      jobId: job.id ?? null,
      jobName: job.name,
      status: 'queued',
    });
  });
}
