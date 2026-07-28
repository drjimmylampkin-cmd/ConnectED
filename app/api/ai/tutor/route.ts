import { NextRequest, NextResponse } from 'next/server';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { assertAIPolicy } from '@/lib/ai/policy';
import { runTutorEngine, tutorRequestSchema } from '@/lib/ai/tutor-engine';
import { assertAIPolicy } from '@/lib/ai/policy';

export const runtime = 'nodejs';

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'ai',
      action: 'use',
      scope: 'own',
      requireSchool: true,
      rateLimitKey: 'ai.tutor',
      rateLimitMax: 30,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = tutorRequestSchema.parse(await request.json());
    assertAIPolicy(guarded.ctx.session, body.mode);

    const result = await runTutorEngine({
      schoolId: guarded.ctx.schoolId,
      userId: guarded.ctx.session.sub,
      request: body,
    });

    return ok(result);
  });
}
