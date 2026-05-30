/**
 * AI usage aggregation.
 *
 * Reads AIRun rows persisted by run-log.ts (and the tutor engine's
 * direct write) and rolls them up into per-school cost reporting.
 *
 * AIRun.tokenUsage is stored as Json so providers can record their own
 * shape; this helper coerces every recognised key to a number and skips
 * malformed values rather than failing the whole aggregation.
 */

import { db } from '@/lib/db';

export interface AIUsageInput {
  schoolId: string;
  periodStart: Date;
  periodEnd: Date;
  /** Cap on the number of AIRun rows pulled; protects against runaway memory use. */
  maxRows?: number;
}

export interface AIUsageRollup {
  periodStart: string;
  periodEnd: string;
  totalRuns: number;
  succeededRuns: number;
  failedRuns: number;
  runningRuns: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  byMode: Array<{
    mode: string;
    runs: number;
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  }>;
  truncated: boolean;
}

const DEFAULT_MAX_ROWS = 10_000;

function coerceTokenCount(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value >= 0) return value;
  return 0;
}

function tokensFrom(tokenUsage: unknown): { input: number; output: number; total: number } {
  if (!tokenUsage || typeof tokenUsage !== 'object') {
    return { input: 0, output: 0, total: 0 };
  }
  const usage = tokenUsage as Record<string, unknown>;
  const input = coerceTokenCount(usage.input);
  const output = coerceTokenCount(usage.output);
  // Prefer an explicit `total` if the provider supplied one; otherwise
  // fall back to input+output. Anthropic returns input/output only;
  // OpenAI returns all three.
  const explicitTotal = coerceTokenCount(usage.total);
  const total = explicitTotal > 0 ? explicitTotal : input + output;
  return { input, output, total };
}

export async function aggregateAIUsage(input: AIUsageInput): Promise<AIUsageRollup> {
  const maxRows = input.maxRows ?? DEFAULT_MAX_ROWS;

  const rows = await db.aIRun.findMany({
    where: {
      schoolId: input.schoolId,
      startedAt: {
        gte: input.periodStart,
        lt: input.periodEnd,
      },
    },
    select: {
      mode: true,
      status: true,
      tokenUsage: true,
    },
    take: maxRows + 1,
  });

  const truncated = rows.length > maxRows;
  const sampled = truncated ? rows.slice(0, maxRows) : rows;

  let succeededRuns = 0;
  let failedRuns = 0;
  let runningRuns = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalTokens = 0;

  const byModeMap = new Map<string, { runs: number; inputTokens: number; outputTokens: number; totalTokens: number }>();

  for (const row of sampled) {
    if (row.status === 'succeeded') succeededRuns += 1;
    else if (row.status === 'failed') failedRuns += 1;
    else if (row.status === 'running' || row.status === 'pending') runningRuns += 1;

    const tokens = tokensFrom(row.tokenUsage);
    totalInputTokens += tokens.input;
    totalOutputTokens += tokens.output;
    totalTokens += tokens.total;

    const modeBucket = byModeMap.get(row.mode) ?? {
      runs: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
    };
    modeBucket.runs += 1;
    modeBucket.inputTokens += tokens.input;
    modeBucket.outputTokens += tokens.output;
    modeBucket.totalTokens += tokens.total;
    byModeMap.set(row.mode, modeBucket);
  }

  const byMode = Array.from(byModeMap.entries())
    .map(([mode, agg]) => ({ mode, ...agg }))
    .sort((a, b) => b.totalTokens - a.totalTokens);

  return {
    periodStart: input.periodStart.toISOString(),
    periodEnd: input.periodEnd.toISOString(),
    totalRuns: sampled.length,
    succeededRuns,
    failedRuns,
    runningRuns,
    totalInputTokens,
    totalOutputTokens,
    totalTokens,
    byMode,
    truncated,
  };
}
