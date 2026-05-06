import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const ReplySchema = z.object({
  body: z.string().min(1).max(10000),
});

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ threadId: string }> },
) {
  try {
    const { threadId } = await params;
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'message', 'read', 'own');

    const { db } = await import('@/lib/db');

    // Verify the caller is a participant and the thread belongs to their school.
    const thread = await db.messageThread.findFirst({
      where: {
        id: threadId,
        schoolId: session.schoolId,
        participants: { has: session.sub },
        isArchived: false,
      },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
          include: { sender: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });

    if (!thread) return NextResponse.json(err('Thread not found'), { status: 404 });

    // Mark all unread messages in this thread as read for the caller.
    await db.message.updateMany({
      where: { threadId, isRead: false, senderId: { not: session.sub } },
      data: { isRead: true, readAt: new Date() },
    });

    return ok(thread);
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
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

    assertCan(session, 'message', 'write', 'own');

    const rl = await rateLimit('messages.reply', session.userId, { limit: 60, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = ReplySchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    // Verify the caller is a participant in the school-scoped thread.
    const thread = await db.messageThread.findFirst({
      where: {
        id: threadId,
        schoolId: session.schoolId,
        participants: { has: session.sub },
        isArchived: false,
      },
      select: { id: true },
    });
    if (!thread) return NextResponse.json(err('Forbidden'), { status: 403 });

    const [message] = await db.$transaction([
      db.message.create({
        data: { threadId, senderId: session.sub, body: body.body },
      }),
      db.messageThread.update({
        where: { id: threadId },
        data: { lastMessageAt: new Date() },
      }),
    ]);

    return ok(message, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
