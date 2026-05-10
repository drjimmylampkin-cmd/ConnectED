/**
 * POST   /api/discussions/[threadId]/upvotes  — upvote a thread (idempotent)
 * DELETE /api/discussions/[threadId]/upvotes  — remove an upvote
 *
 * Toggle is exposed as POST/DELETE rather than a single route because the
 * client tracks the user's own upvote state and the unique constraint
 * (userId, threadId) lets the server enforce idempotence cleanly.
 */

import { NextRequest, NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, noContent, handleError } from '@/lib/api/response';
import { db } from '@/lib/db';

export const runtime = 'nodejs';

async function loadThread(threadId: string, schoolId: string) {
  return db.discussionThread.findFirst({
    where:  { id: threadId, schoolId, isDeleted: false },
    select: { id: true },
  });
}

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  return handleError(async () => {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const thread = await loadThread(threadId, schoolId);
    if (!thread) {
      return NextResponse.json({ ok: false, error: 'Thread not found' }, { status: 404 });
    }

    // Upsert by (userId, threadId) — the @@unique constraint makes a second
    // POST a no-op rather than an error.
    const existing = await db.discussionUpvote.findUnique({
      where: { userId_threadId: { userId: session.sub, threadId } },
      select: { id: true },
    }).catch(() => null);

    if (existing) {
      return ok({ upvoted: true, alreadyUpvoted: true });
    }

    await db.$transaction([
      db.discussionUpvote.create({ data: { userId: session.sub, threadId } }),
      db.discussionThread.update({
        where: { id: threadId },
        data:  { upvoteCount: { increment: 1 } },
      }),
    ]);

    return ok({ upvoted: true, alreadyUpvoted: false }, 201);
  });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  return handleError(async () => {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'discussion', 'write', 'own');

    const thread = await loadThread(threadId, schoolId);
    if (!thread) {
      return NextResponse.json({ ok: false, error: 'Thread not found' }, { status: 404 });
    }

    const existing = await db.discussionUpvote.findUnique({
      where: { userId_threadId: { userId: session.sub, threadId } },
      select: { id: true },
    }).catch(() => null);

    if (!existing) return noContent();

    await db.$transaction([
      db.discussionUpvote.delete({ where: { id: existing.id } }),
      db.discussionThread.update({
        where: { id: threadId },
        data:  { upvoteCount: { decrement: 1 } },
      }),
    ]);

    return noContent();
  });
}
