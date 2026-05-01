export const runtime = 'nodejs';

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, noContent, handleError, notFound, forbidden } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { DISCUSSION_REPLIES, getPostById, getRepliesByPost } from '@/lib/data/discussions';

const replySchema = z.object({ body: z.string().min(1).max(4000) });

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id: postId } = await params;
    const post = getPostById(postId);
    if (!post) return notFound('Post');
    return ok(getRepliesByPost(postId));
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session        = await requireSession();
    const { id: postId } = await params;

    const post = getPostById(postId);
    if (!post) return notFound('Post');

    const body = await parseBody(request, replySchema);
    const now  = new Date().toISOString();

    const reply = {
      id:         `reply-${Date.now()}`,
      postId,
      promptId:   post.promptId,
      authorId:   session.sub,
      authorName: session.name ?? 'Anonymous',
      authorRole: (['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '')
                    ? 'teacher' : 'student') as 'teacher' | 'student',
      body:       body.body,
      createdAt:  now,
      updatedAt:  now,
    };

    DISCUSSION_REPLIES.push(reply);
    return ok(reply, 201);
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session        = await requireSession();
    const { id: replyId } = await params;

    const idx = DISCUSSION_REPLIES.findIndex(r => r.id === replyId);
    if (idx === -1) return notFound('Reply');

    const reply     = DISCUSSION_REPLIES[idx];
    const isTeacher = ['teacher', 'school_admin', 'super_admin'].includes(session.role ?? '');
    if (reply.authorId !== session.sub && !isTeacher) return forbidden();

    DISCUSSION_REPLIES.splice(idx, 1);
    return noContent();
  });
}
