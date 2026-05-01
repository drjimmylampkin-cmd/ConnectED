export const runtime = 'nodejs';
/** POST /api/ai/content/quiz-me — generate questions from current page content */
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, isAIEnabled, AI_MODEL } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const bodySchema = z.object({
  pageContent: z.string().min(50).max(8000),
  count:       z.number().min(1).max(10).default(5),
  subject:     z.string().optional(),
});

export async function POST(request: NextRequest) {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  return handleError(async () => {
    const body = await parseBody(request, bodySchema);
    track('ai.quiz_me', session.sub, session.schoolId ?? '', { subject: body.subject });

    const DEMO = [
      { id: 'q-1', q: 'What is the standard form of a quadratic equation?', options: ['ax² + bx + c = 0', 'ax + b = 0', 'a/x + b = c', 'ax³ + bx = 0'], answer: 0, hint: 'Look for the highest power of x.' },
      { id: 'q-2', q: 'The discriminant b² − 4ac determines:', options: ['Number and type of solutions', 'The vertex location', 'The y-intercept', 'The axis of symmetry'], answer: 0, hint: 'Think about what happens when it is negative.' },
      { id: 'q-3', q: 'Factoring works best when:', options: ['The roots are rational integers', 'The discriminant is negative', 'a > 1', 'The equation has no real roots'], answer: 0, hint: 'You need nice numbers to factor cleanly.' },
    ];

    if (!isAIEnabled()) {
      return ok({ questions: DEMO.slice(0, body.count), model: 'demo' });
    }

    const anthropic = await getAnthropicClient();
    const result    = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: 1500,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system: [{ type: 'text', text: 'You are a K-12 quiz generator. Create multiple-choice comprehension questions based on the provided text. Return a JSON array where each item has: id, q, options (4 strings), answer (0-based index), hint. Return ONLY valid JSON.', cache_control: { type: 'ephemeral' } } as any],
      messages: [{
        role: 'user',
        content: `Generate ${body.count} multiple-choice questions from this content:\n\n${body.pageContent}`,
      }],
    });

    try {
      const text = result.content[0].type === 'text' ? result.content[0].text : '[]';
      return ok({ questions: JSON.parse(text), model: AI_MODEL });
    } catch {
      return ok({ questions: DEMO.slice(0, body.count), model: 'fallback' });
    }
  });
}
