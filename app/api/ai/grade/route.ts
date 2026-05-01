export const runtime = 'nodejs';
/**
 * POST /api/ai/grade
 * Auto-grades a submission against a rubric using Claude.
 * Teacher reviews the AI draft then approves.
 */
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { getAnthropicClient, isAIEnabled, AI_MODEL, MAX_TOKENS } from '@/lib/ai/client';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { aiLimiter, rateLimitResponse } from '@/lib/security/rateLimit';
import { SUBMISSIONS, ASSIGNMENTS } from '@/lib/data/assessments';
import { track } from '@/lib/analytics/track';

const rubricCriterion = z.object({
  name:        z.string(),
  description: z.string(),
  maxPoints:   z.number(),
});

const bodySchema = z.object({
  submissionId: z.string().uuid(),
  rubric:       z.array(rubricCriterion).min(1).max(10),
});

const DEMO_GRADE = {
  scores: [
    { criterion: 'Thesis Statement',  score: 18, maxPoints: 20, feedback: 'Clear and arguable thesis; consider narrowing the claim slightly.' },
    { criterion: 'Evidence',          score: 22, maxPoints: 25, feedback: 'Good use of textual evidence; one quote needs stronger analysis.' },
    { criterion: 'Organization',      score: 17, maxPoints: 20, feedback: 'Logical flow throughout; transition between paragraphs 2-3 is abrupt.' },
    { criterion: 'Writing Mechanics', score: 14, maxPoints: 15, feedback: 'Minor comma errors in two sentences.' },
    { criterion: 'Conclusion',        score: 18, maxPoints: 20, feedback: 'Restates thesis well; could offer a broader implication.' },
  ],
  totalScore: 89,
  totalMaxPoints: 100,
  overallFeedback: 'Strong analytical essay. The argument is well-structured and evidence-based. Focus revision on deepening analysis of secondary sources.',
  confidence: 0.85,
  model: 'demo',
};

export async function POST(request: NextRequest) {
  let session;
  try { session = await requireSession(); } catch { return new Response('Unauthorized', { status: 401 }); }
  assertCan(session, 'submission', 'grade', 'school');

  const rl = await aiLimiter.check(session.sub);
  if (!rl.ok) return rateLimitResponse(rl);

  return handleError(async () => {
    const body       = await parseBody(request, bodySchema);
    const submission = SUBMISSIONS.find(s => s.id === body.submissionId);
    if (!submission || !submission.body) {
      return ok({ error: 'Submission not found or has no text body' });
    }
    const assignment = ASSIGNMENTS.find(a => a.id === submission.assignmentId);
    track('ai.auto_grade', session.sub, session.schoolId ?? '', { submissionId: body.submissionId });

    if (!isAIEnabled()) {
      return ok({ ...DEMO_GRADE, submissionId: body.submissionId });
    }

    const rubricText = body.rubric
      .map(c => `- ${c.name} (${c.maxPoints} pts): ${c.description}`)
      .join('\n');

    const anthropic = await getAnthropicClient();
    const result    = await anthropic.messages.create({
      model: AI_MODEL, max_tokens: MAX_TOKENS.tutor,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      system: [{ type: 'text', text: 'You are an expert teacher grading student work. Return a JSON object with: scores (array of {criterion, score, maxPoints, feedback}), totalScore, totalMaxPoints, overallFeedback, confidence (0-1). Return ONLY valid JSON.', cache_control: { type: 'ephemeral' } } as any],
      messages: [{
        role: 'user',
        content: `Assignment: ${assignment?.title ?? 'Unknown'}\n\nRubric:\n${rubricText}\n\nStudent submission:\n"""\n${submission.body}\n"""\n\nGrade this submission against the rubric.`,
      }],
    });

    try {
      const text = result.content[0].type === 'text' ? result.content[0].text : '{}';
      return ok({ ...JSON.parse(text), submissionId: body.submissionId, model: AI_MODEL });
    } catch {
      return ok({ ...DEMO_GRADE, submissionId: body.submissionId });
    }
  });
}
