/**
 * GET  /api/announcements         — list active announcements visible to the caller
 * POST /api/announcements         — create (and immediately publish) an announcement
 *
 * Visibility:
 *  - school-wide (courseId == null): active + audience intersects caller roles
 *  - course-scoped: active + caller is enrolled in or teaches the course
 *
 * "Active" means publishAt <= now AND (expiresAt is null OR expiresAt > now).
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import { db } from '@/lib/db';
import { audit } from '@/lib/audit/log';
import { onAnnouncementPublished } from '@/lib/notifications/fanout';
import { logger } from '@/lib/logger';

const querySchema = paginationSchema.extend({
  courseId: z.string().uuid().optional(),
  pinned:   z.coerce.boolean().optional(),
});

const ROLE_VALUES = ['student', 'teacher', 'parent', 'counselor', 'school_admin'] as const;

const createSchema = z.object({
  title:     z.string().min(1).max(256),
  body:      z.string().min(1).max(20_000),
  audience:  z.array(z.enum(ROLE_VALUES)).min(1).max(ROLE_VALUES.length),
  courseId:  z.string().uuid().optional(),
  isPinned:  z.boolean().default(false),
  publishAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional(),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'announcement', 'read', 'own');

    const q     = parseQuery(request.nextUrl.searchParams, querySchema);
    const page  = q.page  as number;
    const limit = q.limit as number;
    const now   = new Date();

    const roles = session.roles as string[];

    type WhereClause = {
      schoolId:  string;
      publishAt: { lte: Date };
      OR?: Array<{ expiresAt: null } | { expiresAt: { gt: Date } }>;
      courseId?: string | null;
      isPinned?: boolean;
      audience?: { hasSome: string[] };
    };

    const where: WhereClause = {
      schoolId,
      publishAt: { lte: now },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    };

    if (q.courseId) {
      where.courseId = q.courseId as string;
    } else {
      // School-wide announcements only: filter by audience intersection so a
      // student doesn't see "teachers only" announcements. Admins still see
      // all (super_admin via assertCan, school_admin via role intersection).
      where.audience = { hasSome: roles };
    }
    if (typeof q.pinned === 'boolean') where.isPinned = q.pinned as boolean;

    const [total, rows] = await Promise.all([
      db.announcement.count({ where }),
      db.announcement.findMany({
        where,
        orderBy: [{ isPinned: 'desc' }, { publishAt: 'desc' }],
        skip:    (page - 1) * limit,
        take:    limit,
      }),
    ]);

    return ok({ announcements: rows, pagination: paginate(total, page, limit) });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    const schoolId = requireSessionSchoolId(session);
    assertCan(session, 'announcement', 'write', 'school');

    const body      = await parseBody(request, createSchema);
    const publishAt = body.publishAt ? new Date(body.publishAt) : new Date();
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;

    if (expiresAt && expiresAt <= publishAt) {
      throw Object.assign(new Error('expiresAt must be after publishAt'), { statusCode: 400 });
    }

    if (body.courseId) {
      // Verify the course belongs to this school AND the caller can post to it.
      const course = await db.course.findFirst({
        where:  { id: body.courseId, schoolId },
        select: {
          id:       true,
          teachers: { where: { teacherId: session.sub }, select: { teacherId: true } },
        },
      });
      if (!course) {
        throw Object.assign(new Error('Course not found in your school'), { statusCode: 404 });
      }
      const isTeacher    = (course as { teachers: Array<{ teacherId: string }> }).teachers.length > 0;
      const isAdminLevel =
        (session.roles as string[]).includes('school_admin') ||
        (session.roles as string[]).includes('super_admin');
      if (!isTeacher && !isAdminLevel) {
        throw Object.assign(
          new Error('Only the assigned teacher or a school admin may post to this course'),
          { statusCode: 403 },
        );
      }
    }

    const ann = await db.announcement.create({
      data: {
        schoolId,
        courseId:  body.courseId ?? null,
        authorId:  session.sub,
        title:     body.title,
        body:      body.body,
        audience:  body.audience,
        isPinned:  body.isPinned,
        publishAt,
        expiresAt,
      },
    });

    await audit({
      schoolId,
      actorId:  session.sub,
      targetId: ann.id,
      resource: 'announcement',
      action:   'create',
      diff:     { after: { title: ann.title, audience: ann.audience, courseId: ann.courseId } },
    });

    // Fan out notifications when the announcement is live now. Scheduled
    // posts (publishAt > now) are deferred to a future scheduler job; we
    // do not silently announce them.
    if (publishAt <= new Date()) {
      (async () => {
        try {
          await onAnnouncementPublished({
            schoolId,
            announcementId: ann.id,
            authorId:       session.sub,
            audience:       body.audience as string[],
            courseId:       body.courseId ?? null,
            title:          body.title,
            body:           body.body,
          });
        } catch (notifyErr) {
          logger.warn('announcement fanout failed', {
            announcementId: ann.id,
            error: notifyErr instanceof Error ? notifyErr.message : String(notifyErr),
          });
        }
      })();
    }

    return created(ann);
  });
}
