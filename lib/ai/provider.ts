import type { z } from 'zod';
import { logger } from '@/lib/logger';
import { parseProviderJson } from './json-schema';
import {
  recordProviderFailure,
  recordSuccess,
  shouldAttempt,
} from './circuit-breaker';

export type AIProviderName = 'anthropic' | 'openai';

export interface AIProviderRequest {
  system: string;
  prompt: string;
  mode: 'tutor' | 'study_plan' | 'essay_feedback' | 'risk_summary' | 'grade_suggestion';
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  metadata?: Record<string, unknown>;
}

export interface AIProviderResponse<T> {
  provider: AIProviderName;
  model: string;
  output: T;
  rawText: string;
  tokenUsage?: { input?: number; output?: number; total?: number };
  attempts: number;
  /**
   * True when the primary provider failed and a later provider in the
   * fallback chain produced this response. Surfaced through AIRun
   * provenance so operators can see when AI output came from a
   * non-preferred provider.
   */
  degraded: boolean;
}

export class AIProviderUnavailableError extends Error {
  readonly statusCode = 503;
  constructor(message = 'AI provider is unavailable', public readonly details?: unknown) {
    super(message);
    this.name = 'AIProviderUnavailableError';
  }
}

const DEFAULT_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS ?? 20_000);
const DEFAULT_RETRIES = Number(process.env.AI_RETRY_ATTEMPTS ?? 2);
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-3-5-sonnet-latest';
const OPENAI_MODEL = process.env.OPENAI_MODEL ?? 'gpt-4o-mini';

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number, provider: AIProviderName): Promise<T> {
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new AIProviderUnavailableError(`${provider} timed out after ${timeoutMs}ms`)), timeoutMs);
  });
  return Promise.race([promise, timeout]);
}

async function retry<T>(fn: (attempt: number) => Promise<T>, maxAttempts: number, provider: AIProviderName): Promise<{ value: T; attempts: number }> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return { value: await fn(attempt), attempts: attempt };
    } catch (error) {
      lastError = error;
      logger.warn('AI provider attempt failed', { provider, attempt, error: error instanceof Error ? error.message : String(error) });
      if (attempt < maxAttempts) await sleep(250 * attempt);
    }
  }
  throw new AIProviderUnavailableError(`${provider} failed after ${maxAttempts} attempts`, lastError);
}

async function callAnthropic(request: AIProviderRequest): Promise<Omit<AIProviderResponse<string>, 'output' | 'degraded'>> {
  if (!process.env.ANTHROPIC_API_KEY) throw new AIProviderUnavailableError('Anthropic is not configured: set ANTHROPIC_API_KEY');
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const timeoutMs = request.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const { value, attempts } = await retry(async () => withTimeout(client.messages.create({
    model: ANTHROPIC_MODEL,
    max_tokens: request.maxTokens ?? 2048,
    temperature: request.temperature ?? 0.2,
    system: request.system,
    messages: [{ role: 'user', content: request.prompt }],
  }), timeoutMs, 'anthropic'), DEFAULT_RETRIES + 1, 'anthropic');
  const text = (value.content.find((block) => block.type === 'text') as { type: 'text'; text: string } | undefined)?.text;
  if (!text) throw new AIProviderUnavailableError('Anthropic returned no text content');
  return {
    provider: 'anthropic',
    model: ANTHROPIC_MODEL,
    rawText: text,
    tokenUsage: { input: value.usage?.input_tokens, output: value.usage?.output_tokens },
    attempts,
  };
}

async function callOpenAI(request: AIProviderRequest): Promise<Omit<AIProviderResponse<string>, 'output' | 'degraded'>> {
  if (!process.env.OPENAI_API_KEY) throw new AIProviderUnavailableError('OpenAI fallback is not configured: set OPENAI_API_KEY');
  const { default: OpenAI } = await import('openai');
  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const timeoutMs = request.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const { value, attempts } = await retry(async () => withTimeout(client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: request.temperature ?? 0.2,
    max_tokens: request.maxTokens ?? 2048,
    messages: [
      { role: 'system', content: request.system },
      { role: 'user', content: request.prompt },
    ],
  }), timeoutMs, 'openai'), DEFAULT_RETRIES + 1, 'openai');
  const text = value.choices[0]?.message?.content;
  if (!text) throw new AIProviderUnavailableError('OpenAI returned no text content');
  return {
    provider: 'openai',
    model: OPENAI_MODEL,
    rawText: text,
    tokenUsage: { input: value.usage?.prompt_tokens, output: value.usage?.completion_tokens, total: value.usage?.total_tokens },
    attempts,
  };
}

export async function generateValidatedJson<T>(request: AIProviderRequest, schema: z.ZodSchema<T>): Promise<AIProviderResponse<T>> {
  const providers: Array<{ name: AIProviderName; call: () => Promise<Omit<AIProviderResponse<string>, 'output' | 'degraded'>> }> = [
    { name: 'anthropic', call: () => callAnthropic(request) },
    { name: 'openai', call: () => callOpenAI(request) },
  ];
  const failures: string[] = [];
  let skipped = 0;
  for (let i = 0; i < providers.length; i++) {
    const { name, call } = providers[i];

    if (!shouldAttempt(name)) {
      skipped += 1;
      failures.push(`${name}: breaker open`);
      logger.warn('AI provider skipped (breaker open)', { provider: name, mode: request.mode });
      continue;
    }

    try {
      const response = await call();
      const output = parseProviderJson(response.rawText, schema);
      // Validation succeeded: provider produced usable output, breaker closes.
      recordSuccess(name);
      const degraded = i > 0 || skipped > 0;
      logger.info('AI provider response validated', { provider: response.provider, model: response.model, mode: request.mode, attempts: response.attempts, degraded });
      return { ...response, output, degraded };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${name}: ${message}`);
      // Only provider-level failures should trip the breaker. Schema
      // parse failures get logged but do not count toward the threshold
      // because they indicate a prompt issue, not a provider outage.
      if (error instanceof AIProviderUnavailableError) {
        recordProviderFailure(name);
      }
      logger.warn('AI provider unavailable or invalid', { mode: request.mode, error: message });
    }
  }
  throw new AIProviderUnavailableError('No configured AI provider returned valid structured output', { failures });
}

export function assertAIConfigured() {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.OPENAI_API_KEY) {
    throw new AIProviderUnavailableError('AI is not configured. Set ANTHROPIC_API_KEY or OPENAI_API_KEY.');
  }
}
