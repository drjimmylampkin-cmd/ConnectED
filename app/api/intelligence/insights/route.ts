import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const querySchema = z.object({
  type: z.string().optional(),
  status: z.enum(['open', 'acknowledged', 'resolved', 'dismissed']).default('open'),
  severity: z.enum(['info', 'warning', 'critical']).optional(),
  subjectType: z.string().optional(),
  subjectId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.insights',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));

    const insights = await db.insightCard.findMany({
      where: {
        schoolId: guarded.ctx.schoolId,
        type: query.type,
        status: query.status,
        severity: query.severity,
        subjectType: query.subjectType,
        subjectId: query.subjectId,
      },
      orderBy: { createdAt: 'desc' },
      take: query.limit,
    });

    return ok({ insights, total: insights.length });
  });
}
