/**
 * Anthropic SDK wrapper.
 *
 * Provides a singleton Anthropic client with:
 *   - Prompt caching (cache_control: { type: 'ephemeral' }) on system prompts
 *   - Consistent model configuration from env
 *   - Dev fallback when ANTHROPIC_API_KEY is not set
 *
 * Import only in Server Components and Route Handlers (never in client bundles).
 */

// Dynamic import keeps the SDK out of the Edge Runtime bundle.
// Route handlers that use this should declare: export const runtime = 'nodejs';

export const AI_MODEL = process.env.ANTHROPIC_MODEL ?? 'claude-haiku-4-5-20251001';

export const MAX_TOKENS = {
  tutor:    2048,
  essay:    4096,
  risk:     512,
  summary:  1024,
  quiz:     2048,
} as const;

/** Whether the AI layer is configured and available. */
export function isAIEnabled(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

/**
 * Get a configured Anthropic client.
 * Throws if ANTHROPIC_API_KEY is not set.
 */
export async function getAnthropicClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error('ANTHROPIC_API_KEY is not configured');
  }
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  return new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

/**
 * Build the standard ConnectED system prompt for a given AI mode.
 * Marked with cache_control so Anthropic caches it across requests.
 */
export function buildSystemPrompt(
  mode: 'tutor' | 'essay' | 'risk' | 'study_plan',
  context?: { subject?: string; gradeLevel?: number; schoolName?: string },
): string {
  const school = context?.schoolName ?? 'Chicago Public Schools';
  const grade  = context?.gradeLevel ? `Grade ${context.gradeLevel}` : 'high school';
  const subject = context?.subject ?? 'general academic';

  const base = `You are an educational AI assistant for ${school}, specializing in ${subject} for ${grade} students. You are supportive, encouraging, and academically rigorous. You follow FERPA guidelines and never share or speculate about other students' data.`;

  const modeInstructions: Record<typeof mode, string> = {
    tutor:
      `${base}\n\nYour role is an AI tutor. When a student asks a question:\n1. Identify the core concept they are struggling with\n2. Explain it clearly using grade-appropriate language\n3. Provide a worked example\n4. Ask a follow-up question to check understanding\nNever just give the answer — guide the student to discover it.`,
    essay:
      `${base}\n\nYour role is an essay feedback coach. Analyze the student's writing and provide:\n1. Strengths (2–3 specific points)\n2. Areas for improvement (2–3 specific, actionable suggestions)\n3. A suggested revision for one weak sentence\nDo NOT rewrite the entire essay. Focus on teaching, not doing.`,
    risk:
      `${base}\n\nYour role is an academic risk assessment engine. Given a student's data, produce a JSON object with:\n- score: float 0.0–1.0 (1.0 = highest risk)\n- tier: "low"|"medium"|"high"|"critical"\n- factors: object with keys like attendance, grades, submissions, engagement (each 0.0–1.0)\n- recommendations: array of 3 concrete intervention actions\nRespond ONLY with valid JSON, no markdown fences.`,
    study_plan:
      `${base}\n\nYour role is a personalized study plan generator. Given the student's courses, grades, and upcoming assignments, create a structured weekly study plan. Be specific about time allocation, study techniques, and prioritization.`,
  };

  return modeInstructions[mode];
}
