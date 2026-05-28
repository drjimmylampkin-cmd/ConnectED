import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import {
  createInterventionFromRecommendation,
  type InterventionRecommendation,
} from '@/lib/intelligence/intervention-engine';

export const runtime = 'nodejs';

const recommendationSchema = z.object({
  studentId: z.string().uuid(),
  tier: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  type: z.enum(['academic', 'behavioral', 'attendance', 'sel']),
  area: z.string(),
  name: z.string(),
  description: z.string(),
  frequency: z.enum(['daily', '2x_week', '3x_week', 'weekly']),
  durationMinutes: z.number().int().positive(),
  evidence: z.array(
    z.object({
      label: z.string(),
      value: z.unknown(),
      reason: z.string(),
    }),
  ),
  confidence: z.number().min(0).max(1),
});

const bodySchema = z.object({
  studentId: z.string().uuid(),
  recommendation: recommendationSchema,
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'risk',
      action: 'write',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.interventions.create',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());

    const intervention = await createInterventionFromRecommendation({
      schoolId: guarded.ctx.schoolId,
      studentId: body.studentId,
      assignedBy: guarded.ctx.session.sub,
      recommendation: body.recommendation as InterventionRecommendation,
    });

    return ok(intervention);
  });
}
