import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getSession } from '@/lib/auth';
import { assertCan } from '@/lib/rbac/check';
import { ok, err } from '@/lib/api/response';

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

    const threads = await db.messageThread.findMany({
      where: {
        schoolId: session.schoolId,
        participants: { some: { userId: session.userId } },
        isDeleted: false,
      },
      orderBy: { lastMessageAt: 'desc' },
      take: limit + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      include: {
        participants: { include: { user: { select: { id: true, firstName: true, lastName: true } } } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          select: { id: true, body: true, senderId: true, createdAt: true },
        },
        _count: { select: { messages: { where: { readBy: { none: { userId: session.userId } } } } } },
      },
    });

    const hasMore = threads.length > limit;
    return ok({ threads: threads.slice(0, limit), hasMore, nextCursor: hasMore ? threads[limit - 1].id : null });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertCan(session, 'message', 'write', 'own');

    const body = CreateThreadSchema.parse(await req.json());
    const { db } = await import('@/lib/db');

    const thread = await db.messageThread.create({
      data: {
        schoolId: session.schoolId,
        subject: body.subject,
        lastMessageAt: new Date(),
        participants: {
          create: [
            { userId: session.userId },
            ...body.recipientIds.map(id => ({ userId: id })),
          ],
        },
        messages: {
          create: {
            senderId: session.userId,
            body: body.body,
          },
        },
      },
    });

    return ok(thread, 201);
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json(err('Validation error', e.errors), { status: 422 });
    }
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
