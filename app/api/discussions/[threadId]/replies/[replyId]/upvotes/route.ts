/**
 * POST   /api/discussions/[threadId]/replies/[replyId]/upvotes
 * DELETE /api/discussions/[threadId]/replies/[replyId]/upvotes
 *
 * Mirrors the thread-upvote route but writes to DiscussionReply.upvoteCount
 * and uses the (userId, replyId) unique constraint on DiscussionUpvote.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, noContent, handleError } from '@/lib/api/response';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

async function loadReply(threadId: string, replyId: string, schoolId: string) {
  // Confirm the reply, its thread, and the school all line up — prevents
  // upvoting a reply by quoting only the replyId from another tenant.
  const reply = await db.discussionReply.findFirst({
    where:  { id: replyId, threadId, isDeleted: false },
    select: { id: true, threadId: true, thread: { select: { schoolId: true, isDeleted: true } } },
  });
  if (!reply) return null;
  const t = (reply as { thread: { schoolId: string; isDeleted: boolean } }).thread;
  if (t.isDeleted || t.schoolId !== schoolId) return null;
  return reply;
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string; replyId: string }> },
) {
  return handleError(async () => {
    const { threadId, replyId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const reply = await loadReply(threadId, replyId, schoolId);
    if (!reply) {
      return NextResponse.json({ ok: false, error: 'Reply not found' }, { status: 404 });
    }

    const existing = await db.discussionUpvote.findUnique({
      where: { userId_replyId: { userId: session.sub, replyId } },
      select: { id: true },
    }).catch(() => null);

    if (existing) {
      return ok({ upvoted: true, alreadyUpvoted: true });
    }

    await db.$transaction([
      db.discussionUpvote.create({ data: { userId: session.sub, replyId } }),
      db.discussionReply.update({
        where: { id: replyId },
        data:  { upvoteCount: { increment: 1 } },
      }),
    ]);

    return ok({ upvoted: true, alreadyUpvoted: false }, 201);
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string; replyId: string }> },
) {
  return handleError(async () => {
    const { threadId, replyId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const reply = await loadReply(threadId, replyId, schoolId);
    if (!reply) {
      return NextResponse.json({ ok: false, error: 'Reply not found' }, { status: 404 });
    }

    const existing = await db.discussionUpvote.findUnique({
      where: { userId_replyId: { userId: session.sub, replyId } },
      select: { id: true },
    }).catch(() => null);

    if (!existing) return noContent();

    await db.$transaction([
      db.discussionUpvote.delete({ where: { id: existing.id } }),
      db.discussionReply.update({
        where: { id: replyId },
        data:  { upvoteCount: { decrement: 1 } },
      }),
    ]);

    return noContent();
  });
}
