import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const patchSchema = z.object({
  status: z.enum(['open', 'acknowledged', 'resolved', 'dismissed']),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'write',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.insights.update',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const body = patchSchema.parse(await request.json());

    const existing = await db.insightCard.findFirst({
      where: { id, schoolId: guarded.ctx.schoolId },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(err('Insight not found'), { status: 404 });
    }

    const updated = await db.insightCard.update({
      where: { id },
      data: {
        status: body.status,
        resolvedAt: body.status === 'resolved' ? new Date() : null,
      },
    });

    return ok(updated);
  });
}
