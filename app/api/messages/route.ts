/** GET /api/messages  POST /api/messages (create thread + first message) */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { THREADS, MESSAGES, getThreadsByUser, getMessagesByThread, type MessageThread, type Message } from '@/lib/data/messages';
import { addNotification } from '@/lib/data/notifications';

const createSchema = z.object({
  subject:        z.string().min(1).max(256),
  body:           z.string().min(1).max(10000),
  recipientIds:   z.array(z.string()).min(1).max(50),
  courseId:       z.string().nullable().optional(),
  isAnnouncement: z.boolean().default(false),
});

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const threads = getThreadsByUser(session.sub).map(thread => ({
      ...thread,
      messages: getMessagesByThread(thread.id),
      unreadCount: getMessagesByThread(thread.id).filter(m => !m.readBy.includes(session.sub)).length,
    }));
    return ok({ threads, total: threads.length });
  });
}

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const body = await parseBody(req, createSchema);
    const now  = new Date().toISOString();
    const senderName = `${session.firstName} ${session.lastName}`;

    const thread: MessageThread = {
      id:              crypto.randomUUID(),
      subject:         body.subject,
      participantIds:  body.isAnnouncement ? [] : [session.sub, ...body.recipientIds],
      courseId:        body.courseId ?? null,
      isAnnouncement:  body.isAnnouncement ?? false,
      createdAt:       now,
      updatedAt:       now,
      lastMessageAt:   now,
    };
    THREADS.push(thread);

    const msg: Message = {
      id:          crypto.randomUUID(),
      threadId:    thread.id,
      senderId:    session.sub,
      senderName,
      body:        body.body,
      readBy:      [session.sub],
      createdAt:   now,
    };
    MESSAGES.push(msg);

    // Notify recipients
    for (const recipientId of body.recipientIds) {
      addNotification({
        userId:  recipientId,
        type:    'message_received',
        title:   `New message from ${senderName}`,
        body:    body.body.slice(0, 120),
        link:    `/messages/${thread.id}`,
        isRead:  false,
      });
    }

    return created({ thread, message: msg });
  });
}
