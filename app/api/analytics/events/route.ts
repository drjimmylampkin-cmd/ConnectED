/**
 * POST /api/analytics/events   — ingest client-side events
 * GET  /api/analytics/events   — read events (admin)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { track, getEvents } from '@/lib/analytics/track';
import { rateLimit } from '@/lib/rate-limit';

const eventSchema = z.object({
  event:      z.string().min(1).max(128),
  properties: z.record(z.unknown()).default({}),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();

    const rl = await rateLimit('analytics.events', session.sub, { limit: 500, windowSec: 900 });
    if (!rl.allowed) throw Object.assign(new Error('Too many requests'), { statusCode: 429 });

    const body    = await parseBody(request, eventSchema);
    const schoolId = requireSessionSchoolId(session);

    track(
      body.event,
      session.sub,
      schoolId,
      { ...body.properties, userAgent: request.headers.get('user-agent') ?? '' },
    );

    return ok({ queued: true });
  });
}

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'analytics', 'read', 'school');

    const params  = request.nextUrl.searchParams;
    const events  = await getEvents({
      schoolId: session.schoolId ?? undefined,
      event:    params.get('event') ?? undefined,
      limit:    Number(params.get('limit') ?? 500),
    });

    // Aggregate event counts
    const counts: Record<string, number> = {};
    for (const e of events) counts[e.event] = (counts[e.event] ?? 0) + 1;

    return ok({ events, counts, total: events.length });
  });
}
