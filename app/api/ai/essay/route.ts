/**
 * POST /api/ai/essay
 *
 * Returns structured essay feedback: strengths, improvements, and a
 * suggested revision. Streams the response as SSE.
 */

export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, buildSystemPrompt, AI_MODEL, MAX_TOKENS, isAIEnabled } from '@/lib/ai/client';
import { track } from '@/lib/analytics/track';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

const bodySchema = z.object({
  text:        z.string().min(50).max(10_000),
  prompt:      z.string().max(500).optional(),
  subject:     z.string().optional(),
  gradeLevel:  z.number().int().min(9).max(12).optional(),
});

const DEMO_FEEDBACK = `## Essay Feedback

### ✅ Strengths
1. **Clear thesis statement** — Your opening paragraph establishes a clear and arguable claim.
2. **Effective use of evidence** — You support your arguments with specific textual references.
3. **Strong vocabulary** — Your word choices demonstrate a good command of academic language.

### 🔧 Areas for Improvement
1. **Transitions** — Some paragraph transitions feel abrupt. Try connecting ideas with transitional phrases like "Furthermore," "In contrast," or "Building on this point."
2. **Counterargument** — Your essay would be stronger with a brief acknowledgment and refutation of the opposing view.
3. **Conclusion depth** — The conclusion largely restates the introduction. Consider expanding on the broader significance of your argument.

### ✏️ Suggested Revision
**Original:** "This shows that the author is trying to persuade the audience."
**Revised:** "Through the strategic use of pathos and logos, the author constructs a compelling appeal that targets both the emotional and rational faculties of his audience."

Keep up the great work — you're developing a strong analytical voice! 📝`;

export async function POST(request: NextRequest): Promise<Response> {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }

  const rl = await rateLimit('ai.essay', session.sub, { limit: 20, windowSec: 3600 });
  if (!rl.allowed) {
    return new Response('Too many requests', { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body;
  try { body = bodySchema.parse(await request.json()); } catch { return new Response('Bad Request', { status: 400 }); }

  if (session.schoolId) {
    track('ai.essay_feedback', session.sub, session.schoolId, {
      wordCount: body.text.split(/\s+/).length,
    });
  }

  const encoder = new TextEncoder();

  if (!isAIEnabled()) {
    const stream = new ReadableStream({
      async start(controller) {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'meta', _demo: true })}\n\n`));
          const words = DEMO_FEEDBACK.split(' ');
          for (const w of words) {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', text: w + ' ' })}\n\n`));
            await new Promise(r => setTimeout(r, 20));
          }
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
        } catch {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', text: 'Stream error' })}\n\n`));
        } finally {
          controller.close();
        }
      },
    });
    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'X-Data-Source': 'demo',
      },
    });
  }

  const anthropic    = await getAnthropicClient();
  const systemPrompt = buildSystemPrompt('essay', { subject: body.subject, gradeLevel: body.gradeLevel });
  const userMessage  = body.prompt
    ? `Assignment prompt: ${body.prompt}\n\nStudent essay:\n${body.text}`
    : `Please give feedback on this essay:\n${body.text}`;

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const s = await anthropic.messages.stream({
          model: AI_MODEL, max_tokens: MAX_TOKENS.essay,
          system: [{ type: 'text', text: systemPrompt, cache_control: { type: 'ephemeral' } } as never],
          messages: [{ role: 'user', content: userMessage }],
        });
        for await (const chunk of s) {
          if (chunk.type === 'content_block_delta' && chunk.delta.type === 'text_delta') {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'delta', text: chunk.delta.text })}\n\n`));
          }
        }
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
      } catch (err) {
        logger.error('AI essay stream failed', { error: err instanceof Error ? err.message : String(err) });
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', text: 'Essay analysis failed. Please try again.' })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, { headers: { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache' } });
}
