/**
 * GET    /api/admin/courses  — list all courses for the school (admin only)
 * POST   /api/admin/courses  — create a new course
 * PATCH  /api/admin/courses  — update a course (body must include id)
 * DELETE /api/admin/courses?id=  — archive/delete a course
 */
import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import { COURSES, getCoursesBySchool, type Course } from '@/lib/data/courses';
import { DEMO_SCHOOL_ID } from '@/lib/auth/constants';

export const runtime = 'nodejs';

const querySchema = paginationSchema.extend({
  subject:  z.string().optional(),
  search:   z.string().optional(),
  archived: z.coerce.boolean().default(false),
});

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'read', 'school');

    const q = parseQuery(request.nextUrl.searchParams, querySchema);

    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const page  = q.page  as number;
      const limit = q.limit as number;

      const where: Record<string, unknown> = {
        schoolId:   session.schoolId,
        isArchived: q.archived,
        ...(q.subject ? { subject: { contains: q.subject, mode: 'insensitive' } } : {}),
        ...(q.search  ? {
          OR: [
            { title: { contains: q.search, mode: 'insensitive' } },
            { code:  { contains: q.search, mode: 'insensitive' } },
          ],
        } : {}),
      };

      const [total, courses] = await Promise.all([
        db.course.count({ where }),
        db.course.findMany({ where, orderBy: { title: 'asc' }, skip: (page - 1) * limit, take: limit }),
      ]);

      return ok({ courses, pagination: paginate(total, page, limit) });
    }

    // Dev / demo: return full in-memory roster
    let courses = getCoursesBySchool(session.schoolId ?? DEMO_SCHOOL_ID);
    if (!q.archived) courses = courses.filter(c => !c.isArchived);
    if (q.subject)   courses = courses.filter(c => c.subject.toLowerCase().includes(q.subject!.toLowerCase()));
    if (q.search)    courses = courses.filter(c =>
      c.title.toLowerCase().includes(q.search!.toLowerCase()) ||
      c.code.toLowerCase().includes(q.search!.toLowerCase()),
    );

    const page  = q.page  as number;
    const limit = q.limit as number;
    return ok({ courses: courses.slice((page - 1) * limit, page * limit), pagination: paginate(courses.length, page, limit) });
  });
}

const courseSchema = z.object({
  code:          z.string().min(1).max(20),
  title:         z.string().min(1).max(200),
  description:   z.string().max(2000).nullable().optional(),
  subject:       z.string().min(1).max(100),
  gradeLevel:    z.number().int().min(1).max(12).nullable().optional(),
  credits:       z.number().min(0).max(10).default(1),
  maxEnrollment: z.number().int().min(1).max(500).default(30),
  room:          z.string().max(50).nullable().optional(),
  isPublished:   z.boolean().default(false),
  teacherId:     z.string().optional(),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body = await parseBody(request, courseSchema);
    const now  = new Date().toISOString();

    const course: Course = {
      id:            crypto.randomUUID(),
      schoolId:      session.schoolId ?? DEMO_SCHOOL_ID,
      termId:        'term-current',
      departmentId:  null,
      coverImageUrl: null,
      syllabus:      null,
      isArchived:    false,
      schedule:      [],
      createdAt:     now,
      updatedAt:     now,
      ...body,
      description:   body.description ?? null,
      gradeLevel:    body.gradeLevel  ?? null,
      room:          body.room        ?? null,
    };

    if (isDev()) {
      COURSES.push(course);
      return created({ course });
    }

    const { db } = await import('@/lib/db');
    const created_ = await db.course.create({ data: { ...course, schoolId: session.schoolId! } });
    return created({ course: created_ });
  });
}

const patchSchema = courseSchema.partial().extend({ id: z.string().min(1) });

export async function PATCH(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body = await parseBody(request, patchSchema);

    if (isDev()) {
      const idx = COURSES.findIndex(c => c.id === body.id);
      if (idx === -1) return notFound('Course');
      COURSES[idx] = { ...COURSES[idx], ...body, updatedAt: new Date().toISOString() };
      return ok({ course: COURSES[idx] });
    }

    const { db } = await import('@/lib/db');
    const course = await db.course.update({ where: { id: body.id }, data: body });
    return ok({ course });
  });
}

const deleteSchema = z.object({ id: z.string().min(1) });

export async function DELETE(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const q = parseQuery(request, deleteSchema);

    if (isDev()) {
      const idx = COURSES.findIndex(c => c.id === q.id);
      if (idx === -1) return notFound('Course');
      // Soft-delete: archive rather than remove
      COURSES[idx] = { ...COURSES[idx], isArchived: true, updatedAt: new Date().toISOString() };
      return ok({ deleted: true, id: q.id });
    }

    const { db } = await import('@/lib/db');
    await db.course.update({ where: { id: q.id }, data: { isArchived: true } });
    return ok({ deleted: true, id: q.id });
  });
}
