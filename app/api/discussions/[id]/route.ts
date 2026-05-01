export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, noContent, handleError, notFound, forbidden } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import {
  DISCUSSION_PROMPTS, DISCUSSION_POSTS, DISCUSSION_REPLIES,
  getPostsByPrompt, getRepliesByPost, getParticipationStats,
  getPromptById, getPostById,
} from '@/lib/data/discussions';

const postSchema = z.object({
  body: z.string().min(1).max(10000),
});

const patchPostSchema = z.object({
  body:          z.string().min(1).max(10000).optional(),
  score:         z.number().nullable().optional(),
  feedback:      z.string().max(2000).nullable().optional(),
  status:        z.enum(['draft', 'submitted', 'graded', 'flagged']).optional(),
  isExampleHigh: z.boolean().optional(),
  isExampleLow:  z.boolean().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

// GET /api/discussions/[id] — full prompt with posts + replies
export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    const prompt = getPromptById(id);
    if (!prompt) return notFound('Discussion');

    const isTeacher = ['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '');
    const posts     = getPostsByPrompt(id).map(post => {
      const replies = getRepliesByPost(post.id);
      return {
        ...post,
        // Hide low-quality flag from students
        isExampleLow: isTeacher ? post.isExampleLow : false,
        replies,
      };
    });

    return ok({ prompt, posts, stats: getParticipationStats(id) });
  });
}

// POST /api/discussions/[id] — create a post in this prompt
export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id: promptId } = await params;

    const prompt = getPromptById(promptId);
    if (!prompt) return notFound('Discussion');

    const body    = await parseBody(request, postSchema);
    const words   = body.body.trim().split(/\s+/).filter(Boolean).length;
    const now     = new Date().toISOString();

    const post = {
      id:          `post-${Date.now()}`,
      promptId,
      courseId:    prompt.courseId,
      authorId:    session.sub,
      authorName:  session.name ?? 'Anonymous',
      authorRole:  (['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '')
                     ? 'teacher' : 'student') as 'teacher' | 'student',
      body:        body.body,
      wordCount:   words,
      isExampleHigh: false,
      isExampleLow:  false,
      score:       null,
      feedback:    null,
      status:      'submitted' as const,
      createdAt:   now,
      updatedAt:   now,
    };

    DISCUSSION_POSTS.push(post);
    return ok(post, 201);
  });
}

// PATCH /api/discussions/[id] — update a post (author edits body; teacher grades)
export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    const post = getPostById(id);
    if (!post) return notFound('Post');

    const isTeacher = ['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '');
    if (post.authorId !== session.sub && !isTeacher) return forbidden();

    const body = await parseBody(request, patchPostSchema);
    const now  = new Date().toISOString();

    if (body.body !== undefined)          post.body          = body.body;
    if (body.score !== undefined)         post.score         = body.score;
    if (body.feedback !== undefined)      post.feedback      = body.feedback;
    if (body.status !== undefined)        post.status        = body.status;
    if (body.isExampleHigh !== undefined) post.isExampleHigh = body.isExampleHigh;
    if (body.isExampleLow !== undefined)  post.isExampleLow  = body.isExampleLow;
    post.updatedAt = now;

    if (body.body) {
      post.wordCount = body.body.trim().split(/\s+/).filter(Boolean).length;
    }

    return ok(post);
  });
}

// DELETE /api/discussions/[id] — delete a prompt (teacher) or post (author)
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    const { id }  = await params;

    const isTeacher = ['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '');

    // Try prompt first
    const promptIdx = DISCUSSION_PROMPTS.findIndex(p => p.id === id);
    if (promptIdx !== -1) {
      if (!isTeacher) return forbidden();
      DISCUSSION_PROMPTS.splice(promptIdx, 1);
      // Cascade
      for (let i = DISCUSSION_POSTS.length - 1; i >= 0; i--) {
        if (DISCUSSION_POSTS[i].promptId === id) DISCUSSION_POSTS.splice(i, 1);
      }
      for (let i = DISCUSSION_REPLIES.length - 1; i >= 0; i--) {
        if (DISCUSSION_REPLIES[i].promptId === id) DISCUSSION_REPLIES.splice(i, 1);
      }
      return noContent();
    }

    // Try post
    const postIdx = DISCUSSION_POSTS.findIndex(p => p.id === id);
    if (postIdx !== -1) {
      const post = DISCUSSION_POSTS[postIdx];
      if (post.authorId !== session.sub && !isTeacher) return forbidden();
      DISCUSSION_POSTS.splice(postIdx, 1);
      for (let i = DISCUSSION_REPLIES.length - 1; i >= 0; i--) {
        if (DISCUSSION_REPLIES[i].postId === id) DISCUSSION_REPLIES.splice(i, 1);
      }
      return noContent();
    }

    return notFound('Discussion or post');
  });
}
