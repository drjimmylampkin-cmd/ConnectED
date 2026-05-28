import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { FUNCTION_REGISTRY } from '@/lib/system/function-registry';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'audit',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    return ok({
      functions: FUNCTION_REGISTRY,
      total: FUNCTION_REGISTRY.length,
      productionReady: FUNCTION_REGISTRY.filter((f) => f.productionReady).length,
    });
  });
}
