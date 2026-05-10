export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, err, handleError } from '@/lib/api/response';
import { rateLimit } from '@/lib/rate-limit';
import { track } from '@/lib/analytics/track';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import { essayFeedbackSchema } from '@/lib/ai/json-schema';
import { db } from '@/lib/db';

const bodySchema = z.object({
  submissionId: z.string().uuid(),
  writingDocumentId: z.string().uuid().optional(),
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
export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    const rl = await rateLimit('ai.essay', session.sub, { limit: 20, windowSec: 3600 });
    if (!rl.allowed) return NextResponse.json(err('Too many requests'), { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });

    const body = bodySchema.parse(await request.json());
    assertAIConfigured();

    const submission = await db.submission.findFirst({
      where: {
        id: body.submissionId,
        assignment: { course: { schoolId: session.schoolId } },
        OR: [{ studentId: session.sub }, { assignment: { course: { teachers: { some: { teacherId: session.sub } } } } }],
      },
      include: { assignment: { include: { rubric: true, course: true } } },
    });
    if (!submission || !submission.body) return NextResponse.json(err('Submission not found or has no essay text'), { status: 404 });

    const writingDocument = body.writingDocumentId ? await db.writingDocument.findFirst({
      where: { id: body.writingDocumentId, schoolId: session.schoolId, userId: submission.studentId },
    }) : null;
    const writingTemplate = writingDocument?.templateId ? await db.writingTemplate.findFirst({
      where: { id: writingDocument.templateId, OR: [{ schoolId: session.schoolId }, { schoolId: null }] },
    }) : null;

    const sources = [
      { sourceId: submission.assignment.id, sourceType: 'assignment', title: submission.assignment.title, excerpt: submission.assignment.description ?? 'No assignment description' },
      ...(submission.assignment.rubric ? [{ sourceId: submission.assignment.rubric.id, sourceType: 'rubric', title: submission.assignment.rubric.title, excerpt: JSON.stringify(submission.assignment.rubric.criteria).slice(0, 2000) }] : []),
      ...(writingTemplate ? [{ sourceId: writingTemplate.id, sourceType: 'writing_template', title: writingTemplate.name, excerpt: JSON.stringify(writingTemplate.structure).slice(0, 1600) }] : []),
      { sourceId: submission.id, sourceType: 'submission', title: 'Student essay submission', excerpt: submission.body.slice(0, 5000) },
    ];

    const response = await generateValidatedJson({
      mode: 'essay_feedback',
      maxTokens: 2200,
      system: 'You are a ConnectED essay feedback coach. Use only assignment, rubric, template, and submission context. Return strict JSON only. Do not assign grades. Do not make plagiarism or AI-use claims.',
      prompt: `Return essay feedback using only these sources. Cite source IDs.\n\n${sources.map((source, index) => `[${index + 1}] ${source.sourceType}:${source.sourceId} ${source.title}\n${source.excerpt}`).join('\n\n')}`,
      metadata: { userId: session.sub, schoolId: session.schoolId, submissionId: submission.id },
    }, essayFeedbackSchema);

    const conversation = await db.aIConversation.create({
      data: {
        userId: session.sub,
        schoolId: session.schoolId,
        mode: 'essay_feedback',
        context: { submissionId: submission.id, assignmentId: submission.assignmentId, retrievedSources: sources, provider: response.provider, model: response.model },
        messages: [{ role: 'assistant', content: response.output, ts: new Date().toISOString() }],
        tokenCount: response.tokenUsage?.total ?? 0,
      },
    });

    await db.submission.update({ where: { id: submission.id }, data: { aiGradeSuggestion: { type: 'essay_feedback', conversationId: conversation.id, feedback: response.output } } });
    track('ai.essay_feedback', session.sub, session.schoolId, { submissionId: submission.id, conversationId: conversation.id });
    return ok({ ...response.output, conversationId: conversation.id, provider: response.provider, model: response.model });
  });
}
