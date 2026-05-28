/**
 * Notification fanout — single place server code creates Notification
 * rows so future delivery channels (email, push, SSE) can hook here
 * without each call site re-implementing payload shape.
 */

import { db } from '@/lib/db';

export interface CreateNotificationInput {
  userId: string;
  type: string;
  title: string;
  body?: string | null;
  actionUrl?: string | null;
}

export async function createNotification(input: CreateNotificationInput) {
  return db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      actionUrl: input.actionUrl ?? null,
    },
  });
}

export async function notifySubmissionReturned(input: {
  studentId: string;
  submissionId: string;
  assignmentTitle: string;
}) {
  return createNotification({
    userId: input.studentId,
    type: 'assignment.returned',
    title: 'Submission returned',
    body: `Your submission for ${input.assignmentTitle} has been returned.`,
    actionUrl: `/submissions/${input.submissionId}`,
  });
}

export async function notifyAssignmentGraded(input: {
  studentId: string;
  submissionId: string;
  assignmentTitle: string;
}) {
  return createNotification({
    userId: input.studentId,
    type: 'assignment.graded',
    title: 'New grade posted',
    body: `Your submission for ${input.assignmentTitle} has been graded.`,
    actionUrl: `/submissions/${input.submissionId}`,
  });
}

export async function notifyNewMessage(input: {
  recipientId: string;
  threadId: string;
  senderName: string;
}) {
  return createNotification({
    userId: input.recipientId,
    type: 'message.new',
    title: 'New message',
    body: `${input.senderName} sent you a message.`,
    actionUrl: `/messages/${input.threadId}`,
  });
}
