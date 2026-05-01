export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import {
  DISCUSSION_PROMPTS, DISCUSSION_POSTS, DISCUSSION_REPLIES,
  getPromptsByCourse, getPostsByPrompt, getParticipationStats,
} from '@/lib/data/discussions';

const createPromptSchema = z.object({
  title:               z.string().min(1).max(256),
  body:                z.string().min(1).max(8000),
  type:                z.enum(['discussion', 'reflection', 'debate', 'q_and_a']).default('discussion'),
  unitId:              z.string().nullable().optional(),
  minWords:            z.number().int().min(0).max(2000).default(100),
  peerRepliesRequired: z.number().int().min(0).max(10).default(2),
  dueAt:               z.string().datetime().nullable().optional(),
  pointsPossible:      z.number().min(0).max(200).default(10),
  isPublished:         z.boolean().default(false),
  isPinned:            z.boolean().default(false),
  rubric:              z.array(z.object({
    name:        z.string(),
    points:      z.number(),
    description: z.string(),
  })).default([]),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id: courseId } = await params;

    const prompts = getPromptsByCourse(courseId)
      .filter(p => p.isPublished || session.role === 'teacher' || session.role === 'school_admin' || session.role === 'super_admin');

    const data = prompts.map(prompt => {
      const stats = getParticipationStats(prompt.id);
      const myPost = session.sub
        ? getPostsByPrompt(prompt.id).find(p => p.authorId === session.sub)
        : undefined;

      // Students see low-quality exemplars redacted
      const replies = DISCUSSION_REPLIES.filter(r => r.promptId === prompt.id);
      return {
        ...prompt,
        stats,
        myPostId: myPost?.id ?? null,
        replyCount: replies.length,
      };
    });

    return ok(data);
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { id: courseId } = await params;
    const body     = await parseBody(request, createPromptSchema);

    const now = new Date().toISOString();
    const prompt = {
      id:        `dp-${Date.now()}`,
      courseId,
      unitId:    body.unitId ?? null,
      title:     body.title,
      body:      body.body,
      type:      body.type,
      minWords:  body.minWords,
      peerRepliesRequired: body.peerRepliesRequired,
      dueAt:     body.dueAt ?? null,
      pointsPossible: body.pointsPossible,
      rubric:    body.rubric,
      isPublished: body.isPublished,
      isPinned:  body.isPinned,
      createdBy: session.sub,
      createdAt: now,
      updatedAt: now,
    };

    DISCUSSION_PROMPTS.push(prompt);
    return ok(prompt, 201);
  });
}
