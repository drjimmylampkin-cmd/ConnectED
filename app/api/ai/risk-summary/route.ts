import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { computeStudentRisk } from '@/lib/intelligence/risk-engine';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import { riskSummarySchema } from '@/lib/ai/json-schema';
import { assertAIPolicy, aiPolicyMetadata } from '@/lib/ai/policy';
import { assertNoProductionDemoAI } from '@/lib/ai/safety';
import { createAIRun, completeAIRun, failAIRun } from '@/lib/ai/run-log';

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
    const policy = assertAIPolicy(guarded.ctx.session, 'risk_summary');

    const body = bodySchema.parse(await request.json());

    // Deterministic engine owns the score; the LLM only explains it.
    const risk = await computeStudentRisk({
      schoolId: guarded.ctx.schoolId,
      studentId: body.studentId,
      computedBy: guarded.ctx.session.sub,
    });

    assertNoProductionDemoAI();
    assertAIConfigured();

    const run = await createAIRun({
      schoolId: guarded.ctx.schoolId,
      userId: guarded.ctx.session.sub,
      mode: 'risk_summary',
      promptVersion: 'risk-summary-v1',
      input: { studentId: body.studentId, risk, policy: aiPolicyMetadata(policy) },
    });

    try {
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
            ...aiPolicyMetadata(policy),
          },
        },
        riskSummarySchema,
      );

      await completeAIRun({
        id: run.id,
        provider: response.provider,
        model: response.model,
        output: response.output,
        tokenUsage: response.tokenUsage ?? {},
        provenance: {
          sourceType: 'llm',
          provider: response.provider,
          model: response.model,
          degraded: response.degraded,
          mode: 'risk_summary',
          ...aiPolicyMetadata(policy),
        },
      });

      return ok({
        risk,
        explanation: response.output,
        provider: response.provider,
        model: response.model,
        degraded: response.degraded,
        requiresHumanReview: policy.requiresHumanReview,
      });
    } catch (error) {
      await failAIRun({ id: run.id, error });
      throw error;
    }
  });
}
