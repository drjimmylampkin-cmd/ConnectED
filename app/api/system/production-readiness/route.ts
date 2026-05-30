import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import {
  PRODUCTION_READINESS_CHECKS,
  getReadinessByCategory,
  getReadinessScore,
} from '@/lib/system/production-readiness-registry';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.production_readiness',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    return ok({
      summary: getReadinessScore(),
      byCategory: getReadinessByCategory(),
      checks: PRODUCTION_READINESS_CHECKS,
    });
  });
}
