import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { API_REGISTRY } from '@/lib/api/api-registry';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'system.api_registry',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    return ok({
      total: API_REGISTRY.length,
      byStatus: API_REGISTRY.reduce<Record<string, number>>((acc, item) => {
        acc[item.status] = (acc[item.status] ?? 0) + 1;
        return acc;
      }, {}),
      apis: API_REGISTRY,
    });
  });
}
