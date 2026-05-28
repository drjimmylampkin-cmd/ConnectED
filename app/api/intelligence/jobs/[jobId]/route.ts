import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { getIntelligenceQueue } from '@/lib/jobs/intelligence-queue';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  jobId: z.string().min(1),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.jobs.status',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { jobId } = paramsSchema.parse(await params);

    const queue = getIntelligenceQueue();
    const job = await queue.getJob(jobId);

    if (!job) {
      return NextResponse.json(err('Job not found'), { status: 404 });
    }

    const state = await job.getState();

    return ok({
      jobId: job.id,
      name: job.name,
      state,
      progress: job.progress,
      attemptsMade: job.attemptsMade,
      failedReason: job.failedReason,
      returnvalue: job.returnvalue,
      timestamp: job.timestamp,
      processedOn: job.processedOn,
      finishedOn: job.finishedOn,
    });
  });
}
