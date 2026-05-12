/**
 * POST /api/ai/tutor
 *
 * Tutor / study-plan endpoint. Answers are grounded in retrieved LMS
 * context (course enrollment, current assignments, content embeddings)
 * via lib/ai/tutor-context. Output is zod-validated against
 * tutorResponseSchema or studyPlanSchema and persisted to AIConversation
 * with provider/model provenance and source citations.
 *
 * Refuses to answer when the caller is not enrolled in the requested
 * course or when the course lacks persisted assignment/content data —
 * the tutor must never answer from general model knowledge alone.
 */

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
  mode:    z.enum(['tutor', 'study_plan']).default('tutor'),
  context: z.object({
    courseId:     z.string().uuid(),
    assignmentId: z.string().uuid().optional(),
  }),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });

    const rl = await rateLimit('ai.tutor', session.sub, { limit: 30, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status:  429,
        headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = bodySchema.parse(await request.json());
    assertAIConfigured();

    const context = await buildTutorContext({
      schoolId:     session.schoolId,
      userId:       session.sub,
      courseId:     body.context.courseId,
      assignmentId: body.context.assignmentId,
      question:     body.message,
    });
    if (!context) {
      return NextResponse.json(
        err('Tutor context unavailable for this course. The student must be enrolled and the course must have persisted assignments/content.'),
        { status: 404 },
      );
    }

    const schema = body.mode === 'study_plan' ? studyPlanSchema : tutorResponseSchema;
    const response = await generateValidatedJson({
      mode:      body.mode,
      maxTokens: body.mode === 'study_plan' ? 1800 : 1400,
      system:    'You are the ConnectED tutor. Answer only from retrieved LMS context. Return strict JSON only. Include citations using source IDs from context. Do not invent course facts, due dates, grades, or content.',
      prompt:    tutorPrompt(body.message, context),
      metadata:  { userId: session.sub, schoolId: session.schoolId, courseId: context.course.id },
    }, schema as z.ZodSchema<unknown>);

    const conversation = await db.aIConversation.create({
      data: {
        userId:   session.sub,
        schoolId: session.schoolId,
        mode:     body.mode,
        context: {
          request:          body.context,
          retrievedSources: context.sources,
          provider:         response.provider,
          model:            response.model,
        },
        messages: [
          { role: 'user',      content: body.message,     ts: new Date().toISOString() },
          { role: 'assistant', content: response.output,  ts: new Date().toISOString(),
            citations: (response.output as { citations?: unknown }).citations },
        ],
        tokenCount: response.tokenUsage?.total
          ?? ((response.tokenUsage?.input ?? 0) + (response.tokenUsage?.output ?? 0)),
      },
    });

    track('ai.tutor_message', session.sub, session.schoolId, {
      courseId:       context.course.id,
      mode:           body.mode,
      conversationId: conversation.id,
    });

    return ok({
      ...response.output,
      conversationId: conversation.id,
      provider:       response.provider,
      model:          response.model,
    });
  });
}
