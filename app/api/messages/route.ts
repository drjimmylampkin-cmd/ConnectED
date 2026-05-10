import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { rateLimit } from '@/lib/rate-limit';

export const runtime = 'nodejs';

const CreateThreadSchema = z.object({
  subject: z.string().min(1).max(200),
  body: z.string().min(1).max(10000),
  recipientIds: z.array(z.string().uuid()).min(1).max(10),
});

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'message', 'read', 'own');

    const { searchParams } = new URL(req.url);
    const cursor = searchParams.get('cursor');
    const limit = Math.min(Number(searchParams.get('limit') ?? '20'), 50);

    const { db } = await import('@/lib/db');

    // participants is String[] (array of UUIDs), not a relation.
    // Filter with has() and scope to the caller's school.
    const threads = await db.messageThread.findMany({
      where: {
        schoolId: session.schoolId,
        participants: { has: session.sub },
        isArchived: false,
      },
      orderBy: { lastMessageAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, body: true, senderId: true, createdAt: true, isRead: true },
        },
      },
    });

    const hasMore = threads.length > limit;
    return ok({
      threads: threads.slice(0, limit),
      hasMore,
      nextCursor: hasMore ? threads[limit - 1].id : null,
    });
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'message', 'write', 'own');

    const rl = await rateLimit('messages.create', session.sub, { limit: 30, windowSec: 3600 });
    if (!rl.allowed) {
      return NextResponse.json(err('Too many requests'), {
        status: 429, headers: { 'Retry-After': String(rl.retryAfter) },
      });
    }

    const body = CreateThreadSchema.parse(await req.json());
    if (!session.schoolId) {
      return NextResponse.json(err('No active school context'), { status: 403 });
    }
    const schoolId = session.schoolId;
    const { db } = await import('@/lib/db');

    // Reject recipients that don't belong to the same school. Without this
    // check, an attacker could enumerate cross-tenant user UUIDs by sending
    // them messages and watching for delivery.
    const validRecipients = await db.schoolUser.findMany({
      where: {
        schoolId,
        userId:  { in: body.recipientIds },
        isActive: true,
      },
      select: { userId: true },
    });
    const validIds = new Set(
      (validRecipients as Array<{ userId: string }>).map(r => r.userId),
    );
    const recipientIds = body.recipientIds.filter(id => validIds.has(id));
    if (recipientIds.length === 0) {
      return NextResponse.json(err('No valid recipients in your school'), { status: 400 });
    }

    const allParticipants = [session.sub, ...recipientIds];
    const thread = await db.messageThread.create({
      data: {
        schoolId,
        subject: body.subject,
        lastMessageAt: new Date(),
        participants: allParticipants,
        messages: {
          create: {
            senderId: session.sub,
            body: body.body,
          },
        },
      },
    });

    (async () => {
      try {
        const { onMessageThreadCreated } = await import('@/lib/notifications/fanout');
        await onMessageThreadCreated({
          schoolId,
          senderId:    session.sub,
          recipientIds,
          threadId:    thread.id,
          subject:     body.subject,
          body:        body.body,
        });
      } catch (notifyErr) {
        logger.warn('message thread fanout failed', {
          threadId: thread.id,
          error:    notifyErr instanceof Error ? notifyErr.message : String(notifyErr),
        });
      }
    })();

    return ok(thread, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
