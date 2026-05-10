/**
 * Notification fanout — server-side helpers that create Notification rows
 * in response to domain events.
 *
 * The audit found that no code path anywhere wrote `db.notification.create`
 * outside the dashboard read at lib/analytics/dashboard.ts. The Notification
 * table existed, the read route worked, but no user ever received a
 * notification because no producer fired one. This module centralises the
 * producers.
 *
 * Each public function corresponds to a domain event. They all dedupe
 * recipients (you don't notify the actor about their own action, and you
 * don't notify the same user twice for the same event), batch through
 * createMany for efficiency, and never throw — errors are logged so the
 * upstream mutation succeeds even if notifications fail.
 *
 * Dispatch model: writes are persistent + visible to GET /api/notifications.
 * Real-time delivery is layered separately via the SSE stream at
 * GET /api/notifications/stream.
 */

import { db } from '@/lib/db';
import { logger } from '@/lib/logger';

// ─── Types ───────────────────────────────────────────────────────────────────

export type NotificationType =
  | 'message.new'
  | 'message.reply'
  | 'announcement.posted'
  | 'discussion.reply'
  | 'submission.graded'
  | 'submission.returned'
  | 'integrity.ai_detected'
  | 'integrity.plagiarism_flagged'
  | 'integrity.review_complete';

interface CreateOne {
  userId:    string;
  type:      NotificationType;
  title:     string;
  body?:     string;
  actionUrl?: string;
}

// ─── Core writer ─────────────────────────────────────────────────────────────

async function createMany(rows: CreateOne[]): Promise<void> {
  if (rows.length === 0) return;
  try {
    await db.notification.createMany({
      data: rows.map(r => ({
        userId:    r.userId,
        type:      r.type,
        title:     r.title,
        body:      r.body      ?? null,
        actionUrl: r.actionUrl ?? null,
      })),
      skipDuplicates: true,
    });
  } catch (err) {
    logger.warn('notification fanout persist failed', {
      count: rows.length,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export function dedupe(ids: Array<string | null | undefined>): string[] {
  const out = new Set<string>();
  for (const id of ids) {
    if (typeof id === 'string' && id.length > 0) out.add(id);
  }
  return [...out];
}

export function snippet(body: string, max = 140): string {
  const single = body.replace(/\s+/g, ' ').trim();
  return single.length <= max ? single : single.slice(0, max - 1) + '…';
}

// ─── Event helpers ───────────────────────────────────────────────────────────

export interface MessageThreadCreatedInput {
  schoolId:    string;       // unused for fanout but useful for audit + index
  senderId:    string;
  recipientIds: string[];
  threadId:    string;
  subject:     string;
  body:        string;
}

export async function onMessageThreadCreated(input: MessageThreadCreatedInput): Promise<void> {
  const recipients = dedupe(input.recipientIds.filter(id => id !== input.senderId));
  await createMany(
    recipients.map(userId => ({
      userId,
      type:      'message.new',
      title:     `New message: ${input.subject}`,
      body:      snippet(input.body),
      actionUrl: `/messages?thread=${input.threadId}`,
    })),
  );
}

export interface MessageReplyInput {
  schoolId:      string;
  senderId:      string;
  participantIds: string[]; // includes the sender; we filter
  threadId:      string;
  body:          string;
}

export async function onMessageReplied(input: MessageReplyInput): Promise<void> {
  const recipients = dedupe(input.participantIds.filter(id => id !== input.senderId));
  await createMany(
    recipients.map(userId => ({
      userId,
      type:      'message.reply',
      title:     'New message reply',
      body:      snippet(input.body),
      actionUrl: `/messages?thread=${input.threadId}`,
    })),
  );
}

export interface AnnouncementPublishedInput {
  schoolId:    string;
  announcementId: string;
  authorId:    string;
  audience:    string[];   // ['student','parent', ...] — Announcement.audience
  courseId?:   string | null;
  title:       string;
  body:        string;
}

/**
 * Resolves the audience role names to user ids inside the school and writes
 * one Notification per recipient. Dedupes the author so authors don't notify
 * themselves.
 */
export async function onAnnouncementPublished(input: AnnouncementPublishedInput): Promise<void> {
  let userIds: string[] = [];
  try {
    if (input.courseId) {
      // Course-scoped announcement: fan out to enrolled students + course teachers.
      const [enrollments, teacherMaps] = await Promise.all([
        db.enrollment.findMany({
          where:  { courseId: input.courseId, status: 'ACTIVE' },
          select: { studentId: true },
        }),
        db.teacherCourseMap.findMany({
          where:  { courseId: input.courseId },
          select: { teacherId: true },
        }),
      ]);
      userIds = [
        ...(enrollments  as Array<{ studentId: string }>).map(e => e.studentId),
        ...(teacherMaps  as Array<{ teacherId: string }>).map(t => t.teacherId),
      ];
    } else {
      // School-scoped announcement: fan out to users whose role intersects
      // the audience array. We resolve via UserRole rows.
      const roles = input.audience;
      if (roles.length === 0) return;
      const memberships = await db.userRole.findMany({
        where: {
          schoolId: input.schoolId,
          role: { name: { in: roles } },
          OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
        },
        select: { userId: true },
      });
      userIds = (memberships as Array<{ userId: string }>).map(m => m.userId);
    }
  } catch (err) {
    logger.warn('announcement audience resolution failed', {
      announcementId: input.announcementId,
      error: err instanceof Error ? err.message : String(err),
    });
    return;
  }

  const recipients = dedupe(userIds.filter(id => id !== input.authorId));
  await createMany(
    recipients.map(userId => ({
      userId,
      type:      'announcement.posted',
      title:     input.title,
      body:      snippet(input.body),
      actionUrl: `/announcements/${input.announcementId}`,
    })),
  );
}

export interface DiscussionRepliedInput {
  schoolId:       string;
  threadId:       string;
  threadAuthorId: string;
  parentAuthorId: string | null;
  replyAuthorId:  string;
  replyId:        string;
  body:           string;
}

export async function onDiscussionReplied(input: DiscussionRepliedInput): Promise<void> {
  // Notify the thread author and (if reply-to-reply) the parent reply author.
  // Do not notify the reply author about their own reply.
  const recipients = dedupe(
    [input.threadAuthorId, input.parentAuthorId].filter(id => id !== input.replyAuthorId),
  );
  await createMany(
    recipients.map(userId => ({
      userId,
      type:      'discussion.reply',
      title:     'New reply on your discussion',
      body:      snippet(input.body),
      actionUrl: `/discussions/${input.threadId}#reply-${input.replyId}`,
    })),
  );
}

export interface SubmissionGradedInput {
  schoolId:     string;
  studentId:    string;
  graderId:     string;
  submissionId: string;
  assignmentTitle: string;
  status:       'GRADED' | 'RETURNED';
}

export async function onSubmissionGraded(input: SubmissionGradedInput): Promise<void> {
  if (input.studentId === input.graderId) return;
  const isReturned = input.status === 'RETURNED';
  await createMany([{
    userId:    input.studentId,
    type:      isReturned ? 'submission.returned' : 'submission.graded',
    title:     isReturned
      ? `Returned for revision: ${input.assignmentTitle}`
      : `Graded: ${input.assignmentTitle}`,
    actionUrl: `/gradebook?submission=${input.submissionId}`,
  }]);
}

export interface IntegrityReviewedInput {
  schoolId:   string;
  studentId:  string;
  reviewerId: string;
  reportId:   string;
  reportType: 'plagiarism' | 'ai_detection';
  outcome:    'cleared' | 'flagged' | 'review_pending';
}

export async function onIntegrityReviewed(input: IntegrityReviewedInput): Promise<void> {
  if (input.outcome === 'review_pending') return;
  await createMany([{
    userId:    input.studentId,
    type:      'integrity.review_complete',
    title:     input.reportType === 'plagiarism'
      ? 'Plagiarism report reviewed'
      : 'AI detection report reviewed',
    body:      input.outcome === 'cleared'
      ? 'Your teacher reviewed the report and cleared it.'
      : 'Your teacher reviewed the report and flagged it for follow-up.',
    actionUrl: `/integrity/${input.reportType}/${input.reportId}`,
  }]);
}
