import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';

export const runtime = 'nodejs';

const ReplySchema = z.object({
  body: z.string().min(1).max(10000),
  parentId: z.string().uuid().optional(),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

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

    // Increment view count (fire-and-forget)
    db.discussionThread.update({ where: { id: threadId }, data: { viewCount: { increment: 1 } } }).catch(() => {});

    return ok(thread);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'discussion', 'write', 'own');

    const body = ReplySchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const thread = await db.discussionThread.findUnique({ where: { id: threadId } });
    if (!thread || thread.isDeleted) return NextResponse.json(err('Thread not found'), { status: 404 });
    if (thread.isLocked) return NextResponse.json(err('Thread is locked'), { status: 403 });

    const reply = await db.discussionReply.create({
      data: {
        threadId,
        parentId: body.parentId ?? null,
        authorId: session.userId,
        body: body.body,
      },
    });

    // Update thread stats
    await db.discussionThread.update({
      where: { id: threadId },
      data: { replyCount: { increment: 1 }, lastActivityAt: new Date() },
    });

    return ok(reply, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
