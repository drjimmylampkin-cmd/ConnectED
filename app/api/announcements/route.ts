/** GET /api/announcements  POST /api/announcements */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema } from '@/lib/api/validate';
import { ANNOUNCEMENTS, getAnnouncementsBySchool, type Announcement, type AnnouncementType } from '@/lib/data/announcements';

const querySchema = paginationSchema.extend({
  courseId: z.string().optional(),
  type:     z.enum(['GENERAL','ASSIGNMENT','EXAM','EVENT','URGENT']).optional(),
});

const createSchema = z.object({
  title:      z.string().min(1).max(256),
  body:       z.string().min(1).max(10000),
  type:       z.enum(['GENERAL','ASSIGNMENT','EXAM','EVENT','URGENT']).default('GENERAL'),
  courseId:   z.string().nullable().optional(),
  isPinned:   z.boolean().default(false),
  publishAt:  z.string().datetime().nullable().optional(),
  expiresAt:  z.string().datetime().nullable().optional(),
});

export async function GET(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q = parseQuery(req, querySchema);
    const items = getAnnouncementsBySchool(
      session.schoolId ?? '',
      q.courseId,
    ).filter(a => !q.type || a.type === q.type);
    return ok({ announcements: items, total: items.length });
  });
}

export async function POST(req: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'announcement', 'write', 'school');
    const body = await parseBody(req, createSchema);
    const now  = new Date().toISOString();
    const ann: Announcement = {
      id:          crypto.randomUUID(),
      schoolId:    session.schoolId ?? '',
      courseId:    body.courseId ?? null,
      authorId:    session.sub,
      authorName:  `${session.firstName} ${session.lastName}`,
      type:        (body.type ?? 'GENERAL') as AnnouncementType,
      title:       body.title,
      body:        body.body,
      isPublished: true,
      isPinned:    body.isPinned ?? false,
      publishAt:   body.publishAt ?? now,
      expiresAt:   body.expiresAt ?? null,
      createdAt:   now,
      updatedAt:   now,
    };
    ANNOUNCEMENTS.push(ann);
    return created(ann);
  });
}
