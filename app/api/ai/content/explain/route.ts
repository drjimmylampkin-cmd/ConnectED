export const runtime = 'nodejs';
/** POST /api/ai/content/explain — explain highlighted text at student grade level */
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, isAIEnabled, AI_MODEL, buildSystemPrompt } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const bodySchema = z.object({
  text:       z.string().min(1).max(2000),
  subject:    z.string().optional(),
  gradeLevel: z.number().min(1).max(12).optional(),
  context:    z.string().max(500).optional(),
});

export async function POST(request: NextRequest) {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  return handleError(async () => {
    const body = await parseBody(request, bodySchema);
    track('ai.explain', session.sub, session.schoolId ?? '', { subject: body.subject });

    if (!isAIEnabled()) {
      return ok({
        explanation: `Here's a clear explanation of that concept:\n\n**"${body.text.slice(0, 60)}…"**\n\nThis is referring to a key idea in ${body.subject ?? 'your subject'}. Let me break it down step by step:\n\n1. **Core meaning** — The text is describing how specific principles work together.\n2. **Why it matters** — Understanding this helps with related topics.\n3. **Example** — Think of it like a recipe: each ingredient plays a specific role.\n\nDoes this help clarify things? Feel free to ask a follow-up!`,
        model: 'demo',
      });
    }

    const anthropic = await getAnthropicClient();
    const sysPrompt = buildSystemPrompt('tutor', { subject: body.subject, gradeLevel: body.gradeLevel });
    const result    = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: 512,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system: [{ type: 'text', text: sysPrompt, cache_control: { type: 'ephemeral' } } as any],
      messages: [{
        role: 'user',
        content: `Please explain the following text from my course material in simple, clear language suitable for a grade ${body.gradeLevel ?? 10} student${body.context ? `. Context: ${body.context}` : ''}:\n\n"${body.text}"`,
      }],
    });

    const explanation = result.content[0].type === 'text' ? result.content[0].text : '';
    return ok({ explanation, model: AI_MODEL });
  });
}
