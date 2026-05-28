import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { recommendStudentInterventions } from '@/lib/intelligence/intervention-engine';

export const runtime = 'nodejs';

const bodySchema = z.object({
  studentId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'risk',
      action: 'write',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.interventions.recommend',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());

    const result = await recommendStudentInterventions({
      schoolId: guarded.ctx.schoolId,
      studentId: body.studentId,
      computedBy: guarded.ctx.session.sub,
    });

    return ok(result);
  });
}
