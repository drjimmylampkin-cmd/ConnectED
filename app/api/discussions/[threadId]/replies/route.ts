import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession, AuthError } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId, TenantError } from '@/lib/tenant';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const MAX_NESTING_DEPTH = 1; // top-level reply, plus one level of reply-to-reply

const ReplySchema = z.object({
  body:     z.string().min(1).max(10000),
  parentId: z.string().uuid().optional(),
});

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);

    assertCan(session, 'discussion', 'read', 'school');

    const { db } = await import('@/lib/db');

    // findFirst (not findUnique) so we can scope to schoolId in the same query.
    // Without this filter, any signed-in user from any tenant could read any
    // thread by id — confirmed cross-tenant leak.
    const thread = await db.discussionThread.findFirst({
      where: { id: threadId, schoolId, isDeleted: false },
      include: {
        replies: {
          where: { isDeleted: false, parentId: null },
          orderBy: { createdAt: 'asc' },
          include: {
            children: {
              where: { isDeleted: false },
              orderBy: { createdAt: 'asc' },
            },
          },
        },
      },
    });

    if (!thread) return NextResponse.json(err('Not found'), { status: 404 });

    db.discussionThread
      .update({ where: { id: threadId }, data: { viewCount: { increment: 1 } } })
      .catch((e: unknown) =>
        logger.warn('Failed to increment view count', { threadId, error: String(e) }),
      );

    return ok(thread);
  } catch (e) {
    if (e instanceof AuthError || e instanceof TenantError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    logger.error('Discussion GET failed', { error: String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);

    assertCan(session, 'discussion', 'write', 'own');

    const rl = await rateLimit('discussions.reply', session.sub, { limit: 60, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    let parsed: z.infer<typeof ReplySchema>;
    try {
      parsed = ReplySchema.parse(await req.json());
    } catch (e) {
      if (e instanceof z.ZodError) {
        return NextResponse.json(err('Validation error', e.errors), { status: 422 });
      }
      return NextResponse.json(err('Invalid request body'), { status: 400 });
    }

    const { db } = await import('@/lib/db');

    const thread = await db.discussionThread.findFirst({
      where: { id: threadId, schoolId, isDeleted: false },
      select: { id: true, isLocked: true, authorId: true, courseId: true },
    });
    if (!thread)            return NextResponse.json(err('Thread not found'), { status: 404 });
    if (thread.isLocked)    return NextResponse.json(err('Thread is locked'), { status: 403 });

    // Validate parent reply belongs to *this* thread and respects max depth.
    let parentAuthorId: string | null = null;
    if (parsed.parentId) {
      const parent = await db.discussionReply.findUnique({
        where:  { id: parsed.parentId },
        select: { id: true, threadId: true, parentId: true, authorId: true, isDeleted: true },
      });
      if (!parent || parent.isDeleted) {
        return NextResponse.json(err('Parent reply not found'), { status: 404 });
      }
      if (parent.threadId !== threadId) {
        return NextResponse.json(err('Parent reply belongs to a different thread'), { status: 400 });
      }
      // Walk up to enforce the depth cap. With MAX_NESTING_DEPTH = 1 this is
      // a single check: the parent itself must be a top-level reply.
      let depth   = 1;
      let cursor: string | null = parent.parentId;
      while (cursor) {
        if (depth >= MAX_NESTING_DEPTH) {
          return NextResponse.json(err('Reply nesting too deep'), { status: 400 });
        }
        const next = await db.discussionReply.findUnique({
          where:  { id: cursor },
          select: { parentId: true },
        });
        if (!next) break;
        depth += 1;
        cursor = next.parentId;
      }
      parentAuthorId = parent.authorId;
    }

    const [reply] = await db.$transaction([
      db.discussionReply.create({
        data: {
          threadId,
          parentId: parsed.parentId ?? null,
          authorId: session.sub,
          body:     parsed.body,
        },
      }),
      db.discussionThread.update({
        where: { id: threadId },
        data:  { replyCount: { increment: 1 }, lastActivityAt: new Date() },
      }),
    ]);

    // Notification fanout — fire-and-forget so a notification failure doesn't
    // roll back the reply itself.
    (async () => {
      try {
        const { onDiscussionReplied } = await import('@/lib/notifications/fanout');
        await onDiscussionReplied({
          schoolId,
          threadId,
          threadAuthorId: thread.authorId,
          parentAuthorId,
          replyAuthorId:  session.sub,
          replyId:        reply.id,
          body:           parsed.body,
        });
      } catch (notifyErr) {
        logger.warn('discussion reply fanout failed', {
          threadId,
          error: notifyErr instanceof Error ? notifyErr.message : String(notifyErr),
        });
      }
    })();

    return ok(reply, 201);
  } catch (e) {
    if (e instanceof AuthError || e instanceof TenantError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    logger.error('Discussion POST failed', { error: String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
