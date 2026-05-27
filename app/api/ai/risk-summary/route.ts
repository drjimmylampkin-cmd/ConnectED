import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { computeStudentRisk } from '@/lib/intelligence/risk-engine';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import { riskSummarySchema } from '@/lib/ai/json-schema';
import { assertNoProductionDemoAI } from '@/lib/ai/safety';

export const runtime = 'nodejs';

const bodySchema = z.object({
  studentId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'ai.risk_summary',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());

    // Deterministic engine owns the score; the LLM only explains it.
    const risk = await computeStudentRisk({
      schoolId: guarded.ctx.schoolId,
      studentId: body.studentId,
      computedBy: guarded.ctx.session.sub,
    });

    assertNoProductionDemoAI();
    assertAIConfigured();

    const response = await generateValidatedJson(
      {
        mode: 'risk_summary',
        maxTokens: 800,
        system:
          'You explain deterministic academic risk results to educators. Do not invent facts or new scores. Return strict JSON only. Include a caution that risk scores support, but do not replace, professional judgment.',
        prompt: JSON.stringify(risk),
        metadata: {
          schoolId: guarded.ctx.schoolId,
          userId: guarded.ctx.session.sub,
          studentId: body.studentId,
        },
      },
      riskSummarySchema,
    );

    return ok({
      risk,
      explanation: response.output,
      provider: response.provider,
      model: response.model,
    });
  });
}
