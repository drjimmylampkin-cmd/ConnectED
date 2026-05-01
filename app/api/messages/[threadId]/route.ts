/** GET /api/messages/[threadId]  POST /api/messages/[threadId] (reply) */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { THREADS, MESSAGES, getMessagesByThread, type Message } from '@/lib/data/messages';
import { addNotification } from '@/lib/data/notifications';

type Ctx = { params: Promise<{ threadId: string }> };

const replySchema = z.object({ body: z.string().min(1).max(10000) });

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { threadId } = await params;
    const thread = THREADS.find(t => t.id === threadId);
    if (!thread) return notFound('Thread');
    const messages = getMessagesByThread(threadId);
    // Mark all as read for this user
    messages.forEach(m => { if (!m.readBy.includes(session.sub)) m.readBy.push(session.sub); });
    return ok({ thread, messages });
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { threadId } = await params;
    const thread = THREADS.find(t => t.id === threadId);
    if (!thread) return notFound('Thread');
    const body = await parseBody(req, replySchema);
    const now  = new Date().toISOString();

    const msg: Message = {
      id:          crypto.randomUUID(),
      threadId,
      senderId:    session.sub,
      senderName:  `${session.firstName} ${session.lastName}`,
      body:        body.body,
      readBy:      [session.sub],
      createdAt:   now,
    };
    MESSAGES.push(msg);
    thread.updatedAt = now;
    thread.lastMessageAt = now;

    for (const recipientId of thread.participantIds.filter(id => id !== session.sub)) {
      addNotification({
        userId:  recipientId,
        type:    'message_received',
        title:   `Reply in: ${thread.subject}`,
        body:    body.body.slice(0, 120),
        link:    `/messages/${threadId}`,
        isRead:  false,
      });
    }
    return created(msg);
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { threadId } = await params;
    const thread = THREADS.find(t => t.id === threadId);
    if (!thread) return notFound('Thread');

    if (!thread.participantIds.includes(session.sub)) return notFound('Thread');

    const body = await parseBody(req, z.object({ subject: z.string().min(1).max(500).optional() }));
    if (body.subject) thread.subject = body.subject;
    thread.updatedAt = new Date().toISOString();

    return ok({ thread });
  });
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    const { threadId } = await params;
    const idx = THREADS.findIndex(t => t.id === threadId && t.participantIds.includes(session.sub));
    if (idx === -1) return notFound('Thread');

    // Remove thread and its messages
    const removedThread = THREADS.splice(idx, 1)[0];
    const msgsBefore    = MESSAGES.length;
    for (let i = MESSAGES.length - 1; i >= 0; i--) {
      if (MESSAGES[i].threadId === threadId) MESSAGES.splice(i, 1);
    }

    return ok({ deleted: true, id: threadId, messagesRemoved: msgsBefore - MESSAGES.length });
  });
}
