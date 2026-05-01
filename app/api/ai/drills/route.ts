export const runtime = 'nodejs';
/**
 * GET /api/ai/drills?subject=Mathematics&topic=Quadratic+Equations&difficulty=medium&count=5
 */
import { type NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, isAIEnabled, AI_MODEL } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const DEMO_DRILLS = [
  { id: 'd-1', q: 'Solve: x² + 5x + 6 = 0', options: ['x = -2, -3', 'x = 2, 3', 'x = -1, -6', 'x = 1, 6'], answer: 0, hint: 'Factor: (x+2)(x+3) = 0', explanation: 'Setting each factor to zero gives x = -2 and x = -3.' },
  { id: 'd-2', q: 'What is the discriminant of 2x² − 4x + 1 = 0?', options: ['8', '12', '16', '4'], answer: 0, hint: 'b² − 4ac', explanation: '(-4)² − 4(2)(1) = 16 − 8 = 8' },
  { id: 'd-3', q: 'Solve x² − 6x + 5 = 0 by factoring.', options: ['x = 1, 5', 'x = -1, -5', 'x = 2, 3', 'x = -2, 3'], answer: 0, hint: 'Find factors of 5 that sum to -6.', explanation: '(x−1)(x−5) = 0 → x = 1 or x = 5' },
  { id: 'd-4', q: 'Which method always works to solve a quadratic?', options: ['Quadratic formula', 'Factoring', 'Square roots', 'Graphing'], answer: 0, hint: 'Works even when no integer factors exist.', explanation: 'The quadratic formula x = (−b ± √(b²−4ac)) / 2a always produces exact solutions.' },
  { id: 'd-5', q: 'How many real solutions does x² + 4 = 0 have?', options: ['0', '1', '2', 'Infinitely many'], answer: 0, hint: 'Check the discriminant.', explanation: 'Discriminant = 0 − 16 = −16 < 0, so no real solutions.' },
];

export async function GET(request: NextRequest) {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  const url        = new URL(request.url);
  const subject    = url.searchParams.get('subject') ?? 'Mathematics';
  const topic      = url.searchParams.get('topic') ?? 'Algebra';
  const difficulty = url.searchParams.get('difficulty') ?? 'medium';
  const count      = Math.min(parseInt(url.searchParams.get('count') ?? '5', 10), 10);

  return handleError(async () => {
    track('ai.drills_request', session.sub, session.schoolId ?? '', { subject, topic });

    if (!isAIEnabled()) {
      return ok({ drills: DEMO_DRILLS.slice(0, count), subject, topic, model: 'demo' });
    }

    const anthropic = await getAnthropicClient();
    const result    = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: 1500,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system: [{ type: 'text', text: 'You are a quiz generator for K-12 students. Return a JSON array of multiple-choice questions. Each must have: id (string), q (question text), options (array of 4 strings), answer (0-based index of correct option), hint (string), explanation (string). Return ONLY valid JSON.', cache_control: { type: 'ephemeral' } } as any],
      messages: [{ role: 'user', content: `Generate ${count} ${difficulty} multiple-choice questions about "${topic}" in ${subject} for a high school student.` }],
    });

    try {
      const text  = result.content[0].type === 'text' ? result.content[0].text : '[]';
      const drills = JSON.parse(text);
      return ok({ drills, subject, topic, model: AI_MODEL });
    } catch {
      return ok({ drills: DEMO_DRILLS.slice(0, count), subject, topic, model: 'fallback' });
    }
  });
}
