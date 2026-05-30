/**
 * GET /api/system/queues/[name]/failed?limit=<n>
 *
 * Returns the failed-job tail for a known queue: BullMQ's failed set
 * is the closest thing to a DLQ. Read-only; never re-queues, deletes,
 * or mutates job state.
 *
 * Returns `redisConfigured: false` cleanly when REDIS_URL is unset so
 * the operator UI can render in dev/test environments without errors.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import {
  INSPECTABLE_QUEUE_NAMES,
  inspectFailedJobs,
  type InspectableQueueName,
} from '@/lib/jobs/dlq';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  name: z.string(),
});

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional(),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ name: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.queues.failed',
      rateLimitMax: 60,
      rateLimitWindowSec: 60,
    });

    if (!guarded.ok) return guarded.response;

    const { name } = paramsSchema.parse(await params);
    if (!INSPECTABLE_QUEUE_NAMES.has(name as InspectableQueueName)) {
      return NextResponse.json(
        err(`Unknown queue: ${name}`, {
          allowed: Array.from(INSPECTABLE_QUEUE_NAMES),
        }),
        { status: 400 },
      );
    }

    const query = querySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );

    const result = await inspectFailedJobs({
      queueName: name as InspectableQueueName,
      limit: query.limit,
    });

    return ok(result);
  });
}
