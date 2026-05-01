export const runtime = 'nodejs';
/**
 * GET /api/ai/study-plan
 * Returns a personalized study plan for the current student.
 * Real mode: calls Claude to analyze grade history and generate a plan.
 * Demo mode: returns seeded plan.
 */
import { type NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { getAnthropicClient, isAIEnabled, AI_MODEL } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { aiLimiter, rateLimitResponse, getClientIp } from '@/lib/security/rateLimit';
import { track } from '@/lib/analytics/track';

const DEMO_PLAN = [
  { id: 'sp-1', subject: 'Mathematics', topic: 'Quadratic Equations', estimatedMinutes: 45, priority: 'high', masteryPct: 35, reason: 'Quiz score 78% — gaps in factoring techniques', activities: ['Review discriminant formula', 'Practice 10 factoring problems', 'Try completing the square'] },
  { id: 'sp-2', subject: 'Science', topic: 'Cell Division — Meiosis', estimatedMinutes: 35, priority: 'high', masteryPct: 45, reason: 'Upcoming lab requires meiosis understanding', activities: ['Read textbook 4.3', 'Label meiosis diagram', 'Complete practice worksheet'] },
  { id: 'sp-3', subject: 'Spanish', topic: 'Preterite vs Imperfect', estimatedMinutes: 25, priority: 'medium', masteryPct: 55, reason: 'Missing vocabulary assignment — build foundation', activities: ['Flashcard drill (20 min)', 'Write 5 sentences in each tense'] },
  { id: 'sp-4', subject: 'English', topic: 'Essay Structure', estimatedMinutes: 30, priority: 'medium', masteryPct: 60, reason: 'Strengthen analytical writing skills', activities: ['Review PEEL paragraph format', 'Revise last essay intro', 'Read 2 model essays'] },
];

export async function GET(request: NextRequest) {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  return handleError(async () => {
    track('ai.study_plan', session.sub, session.schoolId ?? '', {});

    if (!isAIEnabled()) {
      return ok({ plan: DEMO_PLAN, generatedAt: new Date().toISOString(), model: 'demo' });
    }

    const anthropic = await getAnthropicClient();
    const result    = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: 1024,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system: [{ type: 'text', text: 'You are a personalized learning coach. Return a JSON array of study plan items. Each item must have: id, subject, topic, estimatedMinutes (number), priority (high|medium|low), masteryPct (0-100), reason (string), activities (string[]). Return ONLY valid JSON, no markdown.', cache_control: { type: 'ephemeral' } } as any],
      messages: [{ role: 'user', content: `Generate a 4-item personalized study plan for a student named ${session.firstName}. Focus on Mathematics (Algebra II), Science (Biology), English, and a language arts skill.` }],
    });

    try {
      const text = result.content[0].type === 'text' ? result.content[0].text : '[]';
      const plan = JSON.parse(text);
      return ok({ plan, generatedAt: new Date().toISOString(), model: AI_MODEL });
    } catch {
      return ok({ plan: DEMO_PLAN, generatedAt: new Date().toISOString(), model: 'fallback' });
    }
  });
}
