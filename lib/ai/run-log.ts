/**
 * AIRun persistence helpers.
 *
 * Wrap AI provider calls with createAIRun() → completeAIRun() / failAIRun()
 * so every AI invocation produces an auditable row in ai_runs. Pair with
 * lib/ai/safety.ts: requireProviderProvenance() before completeAIRun(),
 * and assertNoProductionDemoAI() before invoking the provider at all.
 */

import { db } from '@/lib/db';
import type { Prisma } from '@prisma/client';

export type AIRunMode = 'tutor' | 'essay_feedback' | 'risk_summary' | 'agent' | 'recommendation';

export async function createAIRun(input: {
  schoolId?: string | null;
  userId?: string | null;
  mode: AIRunMode | string;
  input: unknown;
  promptHash?: string;
  promptVersion?: string;
  provenance?: Record<string, unknown>;
}) {
  return db.aIRun.create({
    data: {
      schoolId: input.schoolId ?? null,
      userId: input.userId ?? null,
      mode: input.mode,
      promptHash: input.promptHash,
      input: input.input as Prisma.InputJsonValue,
      status: 'running',
      provenance: {
        promptVersion: input.promptVersion ?? 'unversioned',
        ...(input.provenance ?? {}),
      } as Prisma.InputJsonValue,
    },
  });
}

export async function completeAIRun(input: {
  id: string;
  provider?: string;
  model?: string;
  output: unknown;
  tokenUsage?: unknown;
  provenance?: Record<string, unknown>;
}) {
  return db.aIRun.update({
    where: { id: input.id },
    data: {
      provider: input.provider,
      model: input.model,
      output: input.output as Prisma.InputJsonValue,
      tokenUsage: (input.tokenUsage ?? {}) as Prisma.InputJsonValue,
      provenance: (input.provenance ?? {}) as Prisma.InputJsonValue,
      status: 'succeeded',
      completedAt: new Date(),
    },
  });
}

export async function failAIRun(input: { id: string; error: unknown }) {
  return db.aIRun.update({
    where: { id: input.id },
    data: {
      status: 'failed',
      error: input.error instanceof Error ? input.error.message : String(input.error),
      completedAt: new Date(),
    },
  });
}
