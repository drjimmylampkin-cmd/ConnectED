import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { runAgent } from '@/lib/ai/agent-orchestrator';
import { AGENT_REGISTRY, type AgentKey } from '@/lib/ai/agent-registry';

export const runtime = 'nodejs';

const bodySchema = z.object({
  agentKey: z.enum([
    'academic-risk-advisor',
    'business-intelligence-analyst',
    'tutor-support-agent',
    'integrity-review-assistant',
    'parent-communication-drafter',
  ]),
  goal: z.string().min(5).max(2000),
  payload: z.record(z.unknown()).default({}),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const body = bodySchema.parse(await request.json());
    const definition = AGENT_REGISTRY[body.agentKey as AgentKey];

    const guarded = await guardRoute(request, {
      resource: definition.requiredPermission.resource,
      action: definition.requiredPermission.action,
      scope: definition.requiredPermission.scope,
      requireSchool: true,
      rateLimitKey: `ai.agent.${body.agentKey}`,
      rateLimitMax: 30,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const result = await runAgent({
      agentKey: body.agentKey as AgentKey,
      schoolId: guarded.ctx.schoolId,
      userId: guarded.ctx.session.sub,
      goal: body.goal,
      payload: body.payload,
    });

    return ok(result);
  });
}
