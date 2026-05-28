import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { CAPABILITY_REGISTRY } from '@/lib/system/capability-registry';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.capabilities',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const byStatus = CAPABILITY_REGISTRY.reduce<Record<string, number>>((acc, capability) => {
      acc[capability.status] = (acc[capability.status] ?? 0) + 1;
      return acc;
    }, {});

    return ok({
      capabilities: CAPABILITY_REGISTRY,
      total: CAPABILITY_REGISTRY.length,
      byStatus,
    });
  });
}
