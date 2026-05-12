/**
 * POST /api/ai/essay
 *
 * Returns structured essay feedback grounded in the submission, the
 * assignment, the rubric, and (optionally) a writing template the
 * student is working from. Output is zod-validated against
 * essayFeedbackSchema. Persists the conversation to AIConversation and
 * attaches the structured feedback to Submission.aiGradeSuggestion.
 *
 * The route never assigns a grade or makes plagiarism/AI-use claims —
 * those are separate subsystems with their own reviewer workflows.
 */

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
  submissionId:      z.string().uuid(),
  writingDocumentId: z.string().uuid().optional(),
});

export async function POST(request: NextRequest): Promise<NextResponse> {
  return handleError(async () => {
    const session = await requireSession();
    if (!session.schoolId) return NextResponse.json(err('School context required'), { status: 400 });

    const rl = await rateLimit('ai.essay', session.sub, { limit: 20, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status:  429,
        headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = bodySchema.parse(await request.json());
    assertAIConfigured();

    const submission = await db.submission.findFirst({
      where: {
        id:         body.submissionId,
        assignment: { course: { schoolId: session.schoolId } },
        OR: [
          { studentId: session.sub },
          { assignment: { course: { teachers: { some: { teacherId: session.sub } } } } },
        ],
      },
      include: { assignment: { include: { rubric: true, course: true } } },
    });
    if (!submission || !submission.body) {
      return NextResponse.json(err('Submission not found or has no essay text'), { status: 404 });
    }

    const writingDocument = body.writingDocumentId
      ? await db.writingDocument.findFirst({
          where: {
            id:       body.writingDocumentId,
            schoolId: session.schoolId,
            userId:   submission.studentId,
          },
        })
      : null;
    const writingTemplate = writingDocument?.templateId
      ? await db.writingTemplate.findFirst({
          where: {
            id: writingDocument.templateId,
            OR: [{ schoolId: session.schoolId }, { schoolId: null }],
          },
        })
      : null;

    const sources = [
      {
        sourceId:   submission.assignment.id,
        sourceType: 'assignment',
        title:      submission.assignment.title,
        excerpt:    submission.assignment.description ?? 'No assignment description',
      },
      ...(submission.assignment.rubric
        ? [{
            sourceId:   submission.assignment.rubric.id,
            sourceType: 'rubric',
            title:      submission.assignment.rubric.title,
            excerpt:    JSON.stringify(submission.assignment.rubric.criteria).slice(0, 2000),
          }]
        : []),
      ...(writingTemplate
        ? [{
            sourceId:   writingTemplate.id,
            sourceType: 'writing_template',
            title:      writingTemplate.name,
            excerpt:    JSON.stringify(writingTemplate.structure).slice(0, 1600),
          }]
        : []),
      {
        sourceId:   submission.id,
        sourceType: 'submission',
        title:      'Student essay submission',
        excerpt:    submission.body.slice(0, 5000),
      },
    ];

    const response = await generateValidatedJson({
      mode:      'essay_feedback',
      maxTokens: 2200,
      system:    'You are a ConnectED essay feedback coach. Use only assignment, rubric, template, and submission context. Return strict JSON only. Do not assign grades. Do not make plagiarism or AI-use claims.',
      prompt:    `Return essay feedback using only these sources. Cite source IDs.\n\n${
        sources
          .map((s, i) => `[${i + 1}] ${s.sourceType}:${s.sourceId} ${s.title}\n${s.excerpt}`)
          .join('\n\n')
      }`,
      metadata: { userId: session.sub, schoolId: session.schoolId, submissionId: submission.id },
    }, essayFeedbackSchema);

    const conversation = await db.aIConversation.create({
      data: {
        userId:   session.sub,
        schoolId: session.schoolId,
        mode:     'essay_feedback',
        context: {
          submissionId:     submission.id,
          assignmentId:     submission.assignmentId,
          retrievedSources: sources,
          provider:         response.provider,
          model:            response.model,
        },
        messages: [{
          role:    'assistant',
          content: response.output,
          ts:      new Date().toISOString(),
        }],
        tokenCount: response.tokenUsage?.total ?? 0,
      },
    });

    await db.submission.update({
      where: { id: submission.id },
      data: {
        aiGradeSuggestion: {
          type:           'essay_feedback',
          conversationId: conversation.id,
          feedback:       response.output,
        },
      },
    });

    track('ai.essay_feedback', session.sub, session.schoolId, {
      submissionId:   submission.id,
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
