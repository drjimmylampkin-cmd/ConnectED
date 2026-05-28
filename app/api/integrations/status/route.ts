import { NextRequest } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'integration',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'integrations.status',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const integrations = await db.integration.findMany({
      where: { schoolId: guarded.ctx.schoolId },
      select: {
        id: true,
        type: true,
        name: true,
        status: true,
        isActive: true,
        lastSyncAt: true,
        lastHealthAt: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return ok({
      integrations,
      total: integrations.length,
    });
  });
}
