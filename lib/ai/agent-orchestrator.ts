import { db } from '@/lib/db';
import { AGENT_REGISTRY, type AgentKey } from './agent-registry';
import { runAgentTool } from './agent-tools';
import { buildProvenance } from '@/lib/intelligence/provenance';
import type { Insight } from '@/lib/intelligence/insight-types';

export interface RunAgentInput {
  agentKey: AgentKey;
  schoolId: string;
  userId: string;
  goal: string;
  payload: Record<string, unknown>;
}

function extractInsights(toolOutputs: Record<string, unknown>): Insight[] {
  for (const key of ['academic_intelligence', 'business_intelligence']) {
    const out = toolOutputs[key] as { insights?: unknown } | undefined;
    if (out && Array.isArray(out.insights)) return out.insights as Insight[];
  }
  return [];
}

export async function runAgent(input: RunAgentInput) {
  const definition = AGENT_REGISTRY[input.agentKey];
  if (!definition) throw new Error(`Unknown agent: ${input.agentKey}`);

  const agent = await db.aIAgent.upsert({
    where: { schoolId_key: { schoolId: input.schoolId, key: definition.key } },
    update: {
      name: definition.name,
      description: definition.description,
      category: definition.category,
      enabled: true,
    },
    create: {
      schoolId: input.schoolId,
      key: definition.key,
      name: definition.name,
      description: definition.description,
      category: definition.category,
      enabled: true,
      autonomy: 'assistive',
    },
  });

  const run = await db.aIAgentRun.create({
    data: {
      agentId: agent.id,
      schoolId: input.schoolId,
      userId: input.userId,
      status: 'running',
      goal: input.goal,
      input: input.payload,
      provenance: buildProvenance({
        sourceType: 'deterministic_engine',
        engine: `agent:${definition.key}`,
      }),
    },
  });

  try {
    const toolOutputs: Record<string, unknown> = {};

    for (const toolName of definition.allowedTools) {
      const toolCall = await db.aIAgentToolCall.create({
        data: { runId: run.id, toolName, input: input.payload, status: 'running' },
      });

      try {
        const toolPayload =
          toolName === 'recommendation_engine'
            ? { ...input.payload, insights: extractInsights(toolOutputs) }
            : input.payload;

        const output = await runAgentTool({
          toolName,
          schoolId: input.schoolId,
          userId: input.userId,
          payload: toolPayload,
        });

        toolOutputs[toolName] = output;

        await db.aIAgentToolCall.update({
          where: { id: toolCall.id },
          data: { status: 'succeeded', output: output as object, completedAt: new Date() },
        });
      } catch (error) {
        await db.aIAgentToolCall.update({
          where: { id: toolCall.id },
          data: {
            status: 'failed',
            error: error instanceof Error ? error.message : String(error),
            completedAt: new Date(),
          },
        });
        throw error;
      }
    }

    return db.aIAgentRun.update({
      where: { id: run.id },
      data: {
        status: 'succeeded',
        output: { agent: definition, tools: toolOutputs } as object,
        completedAt: new Date(),
      },
      include: { toolCalls: true },
    });
  } catch (error) {
    await db.aIAgentRun.update({
      where: { id: run.id },
      data: {
        status: 'failed',
        error: error instanceof Error ? error.message : String(error),
        completedAt: new Date(),
      },
    });
    throw error;
  }
}
