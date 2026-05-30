/**
 * GET /api/intelligence/ai-usage?start=<iso>&end=<iso>
 *
 * Aggregates AIRun token usage for the active tenant. Defaults to the
 * trailing 30-day window when no period is supplied. Closes the
 * "Token-usage accounting not aggregated for cost reporting" gap on
 * the ai.provenance readiness check.
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { aggregateAIUsage } from '@/lib/ai/usage';

export const runtime = 'nodejs';

const querySchema = z.object({
  start: z.string().datetime().optional(),
  end: z.string().datetime().optional(),
});

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.ai_usage',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const query = querySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );

    const end = query.end ? new Date(query.end) : new Date();
    const start = query.start
      ? new Date(query.start)
      : new Date(end.getTime() - THIRTY_DAYS_MS);

    const usage = await aggregateAIUsage({
      schoolId: guarded.ctx.schoolId,
      periodStart: start,
      periodEnd: end,
    });

    return ok(usage);
  });
}
