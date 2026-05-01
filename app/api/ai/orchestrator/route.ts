export const runtime = 'nodejs';

/**
 * POST /api/ai/orchestrator
 *
 * Multi-step AI pipeline coordinator. Accepts a named pipeline and runs each
 * step sequentially, feeding each step's output into the next.
 *
 * Supported pipelines:
 *   "grade_and_feedback"  → grade submission → generate written feedback → suggest next steps
 *   "study_gap_analysis"  → analyse grades → identify weak areas → generate study recommendations
 *   "essay_review"        → check structure → check grammar → generate rubric scores → write summary
 *
 * Returns a streaming SSE response; each step emits a `step` event as it completes,
 * followed by a final `done` event with the aggregated result.
 *
 * Body:
 *   { pipeline: string, input: Record<string, unknown> }
 */

import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can } from '@/lib/rbac/check';
import { badRequest } from '@/lib/api/response';
import { getAnthropicClient, isAIEnabled, AI_MODEL } from '@/lib/ai/client';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const bodySchema = z.object({
  pipeline: z.enum(['grade_and_feedback', 'study_gap_analysis', 'essay_review']),
  input:    z.record(z.unknown()),
});

type StepResult = Record<string, unknown>;

interface PipelineStep {
  name:   string;
  prompt: (input: Record<string, unknown>, prev: StepResult) => string;
}

const PIPELINES: Record<string, PipelineStep[]> = {
  grade_and_feedback: [
    {
      name:   'score',
      prompt: (input) =>
        `You are a teacher grading a student submission. Rubric: ${JSON.stringify(input.rubric ?? {})}. Submission: "${input.submission}". Return JSON: { score: number (0-100), justification: string }`,
    },
    {
      name:   'feedback',
      prompt: (input, prev) =>
        `Based on this score (${(prev.score as number) ?? 0}/100) and justification ("${prev.justification}"), write encouraging written feedback for the student about their submission: "${input.submission}". 3-5 sentences. Return JSON: { feedback: string }`,
    },
    {
      name:   'next_steps',
      prompt: (_, prev) =>
        `Given this feedback: "${prev.feedback}", suggest 3 concrete next steps the student should take. Return JSON: { nextSteps: string[] }`,
    },
  ],
  study_gap_analysis: [
    {
      name:   'identify_gaps',
      prompt: (input) =>
        `Analyse these course grades: ${JSON.stringify(input.grades ?? [])}. Identify the 3 weakest subject areas. Return JSON: { gaps: Array<{ subject: string, score: number, concern: string }> }`,
    },
    {
      name:   'recommendations',
      prompt: (_, prev) =>
        `For these learning gaps: ${JSON.stringify(prev.gaps)}, generate a targeted study plan with specific activities. Return JSON: { plan: Array<{ subject: string, topic: string, activities: string[], estimatedMinutes: number }> }`,
    },
  ],
  essay_review: [
    {
      name:   'structure',
      prompt: (input) =>
        `Review the structure of this essay: "${input.essay}". Evaluate: thesis, body paragraphs, conclusion. Return JSON: { structureScore: number (0-25), structureFeedback: string }`,
    },
    {
      name:   'grammar',
      prompt: (input) =>
        `Check grammar and style in this essay: "${input.essay}". Return JSON: { grammarScore: number (0-25), grammarFeedback: string, corrections: string[] }`,
    },
    {
      name:   'summary',
      prompt: (input, prev) =>
        `Summarize the review of this essay with structure score ${prev.structureScore}/25 and grammar score ${prev.grammarScore}/25. Essay: "${input.essay}". Return JSON: { totalScore: number (0-100), summary: string, grade: string }`,
    },
  ],
};

function sseEvent(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

export async function POST(request: NextRequest): Promise<Response> {
  let session;
  try { session = await requireSession(); } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  let rawBody: unknown;
  try { rawBody = await request.json(); } catch {
    return badRequest('Invalid JSON');
  }

  const parsed = bodySchema.safeParse(rawBody);
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0].message);
  }

  const { pipeline, input } = parsed.data;
  const steps = PIPELINES[pipeline];

  track('ai.orchestrator', session.sub, session.schoolId ?? '', { pipeline });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: Record<string, unknown>) => {
        try { controller.enqueue(encoder.encode(sseEvent(data))); } catch { /* disconnected */ }
      };

      send({ type: 'start', pipeline, stepCount: steps.length });

      const aggregated: StepResult = {};

      if (!isAIEnabled()) {
        // Demo mode — return mock results
        for (const step of steps) {
          send({ type: 'step', name: step.name, result: { demo: true, step: step.name } });
          Object.assign(aggregated, { [step.name]: { demo: true } });
        }
        send({ type: 'done', pipeline, result: aggregated });
        controller.close();
        return;
      }

      try {
        const anthropic = await getAnthropicClient();

        for (const step of steps) {
          const prompt = step.prompt(input as Record<string, unknown>, aggregated);

          const response = await anthropic.messages.create({
            model:      AI_MODEL,
            max_tokens: 512,
            system:     'You are a helpful educational AI. Always respond with valid JSON only, no markdown.',
            messages:   [{ role: 'user', content: prompt }],
          });

          let result: StepResult = {};
          try {
            const text = response.content[0].type === 'text' ? response.content[0].text : '{}';
            result = JSON.parse(text) as StepResult;
          } catch { result = { raw: response.content[0].type === 'text' ? response.content[0].text : '' }; }

          Object.assign(aggregated, result);
          send({ type: 'step', name: step.name, result });
        }

        send({ type: 'done', pipeline, result: aggregated });
      } catch (err) {
        send({ type: 'error', message: 'Pipeline execution failed', pipeline });
      }

      try { controller.close(); } catch { /* already closed */ }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type':      'text/event-stream',
      'Cache-Control':     'no-cache, no-store',
      'Connection':        'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  });
}
