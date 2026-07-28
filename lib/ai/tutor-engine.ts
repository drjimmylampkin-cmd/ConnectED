import { z } from 'zod';
import { db } from '@/lib/db';
import { track } from '@/lib/analytics/track';
import { buildTutorContext, tutorPrompt } from '@/lib/ai/tutor-context';
import { assertAIConfigured, generateValidatedJson } from '@/lib/ai/provider';
import { tutorResponseSchema, studyPlanSchema } from '@/lib/ai/json-schema';
import { assertNoProductionDemoAI, requireProviderProvenance } from '@/lib/ai/safety';

export const tutorRequestSchema = z.object({
  message: z.string().min(1).max(4000),
  mode: z.enum(['tutor', 'study_plan']).default('tutor'),
  context: z.object({
    courseId: z.string().uuid(),
    assignmentId: z.string().uuid().optional(),
  }),
});

export type TutorRequest = z.infer<typeof tutorRequestSchema>;

export async function runTutorEngine(input: {
  schoolId: string;
  userId: string;
  request: TutorRequest;
}) {
  assertNoProductionDemoAI();
  assertAIConfigured();

  const context = await buildTutorContext({
    schoolId: input.schoolId,
    userId: input.userId,
    courseId: input.request.context.courseId,
    assignmentId: input.request.context.assignmentId,
    question: input.request.message,
  });

  if (!context) {
    const error = new Error(
      'Tutor context unavailable for this course. The student must be enrolled and the course must have persisted assignments/content.',
    ) as Error & { statusCode?: number };
    error.statusCode = 404;
    throw error;
  }

  const schema = input.request.mode === 'study_plan' ? studyPlanSchema : tutorResponseSchema;

  const response = await generateValidatedJson(
    {
      mode: input.request.mode,
      maxTokens: input.request.mode === 'study_plan' ? 1800 : 1400,
      system:
        'You are the ConnectED tutor. Answer only from retrieved LMS context. Return strict JSON only. Include citations using source IDs from context. Do not invent course facts, due dates, grades, or content.',
      prompt: tutorPrompt(input.request.message, context),
      metadata: {
        userId: input.userId,
        schoolId: input.schoolId,
        courseId: context.course.id,
      },
    },
    schema as z.ZodSchema<Record<string, unknown>>,
  );

  requireProviderProvenance(response);

  const tokenTotal =
    response.tokenUsage?.total ?? (response.tokenUsage?.input ?? 0) + (response.tokenUsage?.output ?? 0);

  const conversation = await db.aIConversation.create({
    data: {
      userId: input.userId,
      schoolId: input.schoolId,
      mode: input.request.mode,
      context: {
        request: input.request.context,
        retrievedSources: context.sources,
        provider: response.provider,
        model: response.model,
        degraded: response.degraded,
      },
      messages: [
        { role: 'user', content: input.request.message, ts: new Date().toISOString() },
        {
          role: 'assistant',
          content: response.output,
          ts: new Date().toISOString(),
          citations: (response.output as { citations?: unknown }).citations,
        },
      ],
      tokenCount: tokenTotal,
    },
  });

  await db.aIRun.create({
    data: {
      schoolId: input.schoolId,
      userId: input.userId,
      mode: input.request.mode,
      provider: response.provider,
      model: response.model,
      input: input.request,
      output: response.output,
      status: 'succeeded',
      tokenUsage: response.tokenUsage ?? {},
      provenance: {
        sourceType: 'llm',
        provider: response.provider,
        model: response.model,
        degraded: response.degraded,
        promptVersion: 'tutor-v1',
        contextSourceCount: context.sources.length,
        generatedAt: new Date().toISOString(),
      },
      completedAt: new Date(),
    },
  });

  track('ai.tutor_message', input.userId, input.schoolId, {
    courseId: context.course.id,
    mode: input.request.mode,
    conversationId: conversation.id,
    provider: response.provider,
    model: response.model,
    degraded: response.degraded,
  });

  return {
    ...response.output,
    conversationId: conversation.id,
    provider: response.provider,
    model: response.model,
    degraded: response.degraded,
  };
}
