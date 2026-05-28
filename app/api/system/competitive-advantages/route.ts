import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { COMPETITIVE_ADVANTAGES } from '@/lib/system/competitive-advantage-registry';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.competitive_advantages',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    return ok({
      advantages: COMPETITIVE_ADVANTAGES,
      total: COMPETITIVE_ADVANTAGES.length,
      priority: {
        p0: COMPETITIVE_ADVANTAGES.filter((item) => item.buildPriority === 'P0').length,
        p1: COMPETITIVE_ADVANTAGES.filter((item) => item.buildPriority === 'P1').length,
        p2: COMPETITIVE_ADVANTAGES.filter((item) => item.buildPriority === 'P2').length,
      },
    });
  });
}
