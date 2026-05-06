import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession, AuthError } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const ReplySchema = z.object({
  body:     z.string().min(1).max(10000),
  parentId: z.string().uuid().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session = await requireSession();

    assertCan(session, 'discussion', 'read', 'school');

    const { db } = await import('@/lib/db');

    const thread = await db.discussionThread.findUnique({
      where: { id: threadId, isDeleted: false },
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

    // Increment view count (best-effort, non-blocking)
    db.discussionThread
      .update({ where: { id: threadId }, data: { viewCount: { increment: 1 } } })
      .catch((e: unknown) =>
        logger.warn('Failed to increment view count', { threadId, error: String(e) }),
      );

    return ok(thread);
  } catch (e) {
    if (e instanceof AuthError) {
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
    const session = await requireSession();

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

    const thread = await db.discussionThread.findUnique({ where: { id: threadId } });
    if (!thread || thread.isDeleted) return NextResponse.json(err('Thread not found'), { status: 404 });
    if (thread.isLocked)            return NextResponse.json(err('Thread is locked'), { status: 403 });

    // Atomic: create reply + update thread stats in a single transaction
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

    return ok(reply, 201);
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json(err(e.message), { status: e.statusCode });
    }
    logger.error('Discussion POST failed', { error: String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
