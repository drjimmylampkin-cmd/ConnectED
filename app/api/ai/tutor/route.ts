export const runtime = 'nodejs';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, err, handleError } from '@/lib/api/response';
import { rateLimit } from '@/lib/rate-limit';
import { track } from '@/lib/analytics/track';
import { buildTutorContext, tutorPrompt } from '@/lib/ai/tutor-context';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import { tutorResponseSchema, studyPlanSchema } from '@/lib/ai/json-schema';
import { db } from '@/lib/db';

const bodySchema = z.object({
  message: z.string().min(1).max(4000),
  mode: z.enum(['tutor', 'study_plan']).default('tutor'),
  context: z.object({
    courseId: z.string().uuid(),
    assignmentId: z.string().uuid().optional(),
  }),
});

// ─── demo responses when API key is absent ─────────────────────────��──────────

const DEMO_RESPONSES: Record<string, string> = {
  default:
    "Great question! Let me break this down for you.\n\nFirst, let's identify the core concept. The key idea here is to approach this step-by-step:\n\n1. **Understand the problem** — read it carefully and identify what's being asked\n2. **Identify relevant concepts** — what formulas or principles apply?\n3. **Work through it systematically** — one step at a time\n\nCan you tell me which specific part is giving you trouble? That will help me give you a more targeted explanation! 📚",
  quadratic:
    "Excellent — quadratic equations are a foundational topic! 🎯\n\nA quadratic equation has the form **ax² + bx + c = 0**. To solve it, you have three main methods:\n\n**1. Factoring** (fastest when it works)\n   x² + 5x + 6 = 0  →  (x + 2)(x + 3) = 0  →  x = -2 or x = -3\n\n**2. Quadratic Formula** (always works)\n   x = (-b ± √(b²-4ac)) / 2a\n\n**3. Completing the Square** (builds deep understanding)\n\nWhich method would you like to practice? Try solving **x² - 7x + 10 = 0** using factoring — what do you get?",
};

function getDemoResponse(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('quadratic') || lower.includes('equation') || lower.includes('factor')) {
    return DEMO_RESPONSES.quadratic;
  }
  return DEMO_RESPONSES.default;
}

// ─── SSE helpers ────────────────────────────���───────────────────────���─────────

function sseMessage(data: Record<string, unknown>): string {
  return `data: ${JSON.stringify(data)}\n\n`;
}

// ─── handler ──────────────────────────────────────────────────────────────────

export async function POST(request: NextRequest): Promise<Response> {
  let session;
  try {
    session = await requireSession();
  } catch {
    return new Response('Unauthorized', { status: 401 });
  }

  const rl = await rateLimit('ai.tutor', session.sub, { limit: 30, windowSec: 3600 });
  if (!rl.allowed) {
    return new Response('Too many requests', { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body;
  try {
    const raw = await request.json() as unknown;
    body = bodySchema.parse(raw);
  } catch {
    return new Response('Bad Request', { status: 400 });
  }

  if (session.schoolId) {
    track('ai.tutor_message', session.sub, session.schoolId, {
      subject: body.subject, historyLen: body.history.length,
    });
  }

  // ── Demo mode (no API key) ───────────────────────���─────────────────────────
  if (!isAIEnabled()) {
    const demoText = getDemoResponse(body.message);
    const encoder  = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        controller.enqueue(encoder.encode(sseMessage({ type: 'meta', _demo: true })));
        const words = demoText.split(' ');
        for (const word of words) {
          controller.enqueue(encoder.encode(sseMessage({ type: 'delta', text: word + ' ' })));
          await new Promise(r => setTimeout(r, 30));
        }
        controller.enqueue(encoder.encode(sseMessage({ type: 'done', text: '' })));
        controller.close();
      },
export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });
    const rl = await rateLimit('ai.tutor', session.sub, { limit: 30, windowSec: 3600 });
    if (!rl.allowed) return NextResponse.json(err('Too many requests'), { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });

    const body = bodySchema.parse(await request.json());
    assertAIConfigured();

    const context = await buildTutorContext({
      schoolId: session.schoolId,
      userId: session.sub,
      courseId: body.context.courseId,
      assignmentId: body.context.assignmentId,
      question: body.message,
    });
    if (!context) {
      return NextResponse.json(err('Tutor context unavailable for this course. The student must be enrolled and the course must have persisted assignments/content.'), { status: 404 });
    }

    const schema = body.mode === 'study_plan' ? studyPlanSchema : tutorResponseSchema;
    const response = await generateValidatedJson({
      mode: body.mode,
      maxTokens: body.mode === 'study_plan' ? 1800 : 1400,
      system: 'You are the ConnectED tutor. Answer only from retrieved LMS context. Return strict JSON only. Include citations using source IDs from context. Do not invent course facts, due dates, grades, or content.',
      prompt: tutorPrompt(body.message, context),
      metadata: { userId: session.sub, schoolId: session.schoolId, courseId: context.course.id },
    }, schema as z.ZodSchema<any>);

    const conversation = await db.aIConversation.create({
      data: {
        userId: session.sub,
        schoolId: session.schoolId,
        mode: body.mode,
        context: { request: body.context, retrievedSources: context.sources, provider: response.provider, model: response.model },
        messages: [
          { role: 'user', content: body.message, ts: new Date().toISOString() },
          { role: 'assistant', content: response.output, ts: new Date().toISOString(), citations: (response.output as { citations?: unknown }).citations },
        ],
        tokenCount: response.tokenUsage?.total ?? (response.tokenUsage?.input ?? 0) + (response.tokenUsage?.output ?? 0),
      },
    });

    track('ai.tutor_message', session.sub, session.schoolId, { courseId: context.course.id, mode: body.mode, conversationId: conversation.id });
    return ok({ ...response.output, conversationId: conversation.id, provider: response.provider, model: response.model });
  });
}
