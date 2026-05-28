import { NextRequest } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { rankRecommendations } from '@/lib/intelligence/recommendation-engine';
import type { Insight } from '@/lib/intelligence/insight-types';

export const runtime = 'nodejs';

const SNAPSHOT_TYPES = ['business', 'academic', 'risk'] as const;
type SnapshotType = (typeof SNAPSHOT_TYPES)[number];

const querySchema = z.object({
  types: z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()) : Array.from(SNAPSHOT_TYPES)))
    .pipe(z.array(z.enum(SNAPSHOT_TYPES)).min(1).max(SNAPSHOT_TYPES.length)),
  max: z.coerce.number().int().min(1).max(50).default(10),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.recommendations',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));

    const latestPerType = await Promise.all(
      query.types.map((type) =>
        db.intelligenceSnapshot.findFirst({
          where: { schoolId: guarded.ctx.schoolId, type },
          orderBy: { createdAt: 'desc' },
          select: { id: true, type: true, insights: true, createdAt: true },
        }),
      ),
    );

    const sourceSnapshots: Array<{ id: string; type: SnapshotType; createdAt: Date }> = [];
    const insights: Insight[] = [];

    for (const snap of latestPerType) {
      if (!snap) continue;
      sourceSnapshots.push({ id: snap.id, type: snap.type as SnapshotType, createdAt: snap.createdAt });
      if (Array.isArray(snap.insights)) {
        insights.push(...(snap.insights as unknown as Insight[]));
      }
    }

    const result = rankRecommendations({ insights, maxActions: query.max });

    return ok({
      ...result,
      insightCount: insights.length,
      sourceSnapshots,
    });
  });
}
