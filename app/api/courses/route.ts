/**
 * GET  /api/courses   — list courses (filtered by role)
 * POST /api/courses   — create a course (teacher / admin)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, handleError } from '@/lib/api/response';
import { parseBody, parseQuery, paginationSchema, paginate } from '@/lib/api/validate';
import {
  COURSES, getCoursesBySchool, getCoursesByStudent, getCoursesByTeacher,
  type Course,
} from '@/lib/data/courses';
import { DEMO_SCHOOL_ID } from '@/lib/auth/constants';

export const runtime = 'nodejs';

const querySchema = paginationSchema.extend({
  subject:  z.string().optional(),
  search:   z.string().optional(),
  archived: z.coerce.boolean().default(false),
});

const createSchema = z.object({
  code:          z.string().min(1).max(32),
  title:         z.string().min(1).max(256),
  description:   z.string().max(2000).optional(),
  subject:       z.string().min(1).max(64),
  gradeLevel:    z.number().int().min(9).max(12).optional(),
  credits:       z.number().min(0.5).max(4).default(1.0),
  maxEnrollment: z.number().int().min(1).max(200).default(30),
  room:          z.string().max(32).optional(),
  termId:        z.string().uuid().optional(),
  departmentId:  z.string().uuid().optional(),
});

const isDev = () =>
  process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q       = parseQuery(request.nextUrl.searchParams, querySchema);

    // Production: query DB directly with server-side filtering and pagination
    if (!isDev()) {
      const { db } = await import('@/lib/db');
      const roles  = session.roles as string[];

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

      if (roles.includes('teacher')) {
        (where as Record<string, unknown>).teacherMaps = { some: { teacherId: session.sub } };
      } else if (!roles.includes('super_admin') && !roles.includes('school_admin')) {
        // Student / parent — only enrolled courses
        (where as Record<string, unknown>).enrollments = { some: { userId: session.sub, status: 'active' } };
      }

      const page  = q.page  as number;
      const limit = q.limit as number;
      const [total, courses] = await Promise.all([
        db.course.count({ where }),
        db.course.findMany({
          where,
          orderBy: { title: 'asc' },
          skip:    (page - 1) * limit,
          take:    limit,
        }),
      ]);

      return ok({ courses, pagination: paginate(total, page, limit) });
    }

    // Dev / demo: in-memory data
    let courses: Course[];
    const roles = session.roles as string[];
    if (roles.includes('super_admin') || roles.includes('school_admin')) {
      courses = getCoursesBySchool(session.schoolId ?? DEMO_SCHOOL_ID);
    } else if (roles.includes('teacher')) {
      courses = getCoursesByTeacher(session.sub);
    } else {
      courses = getCoursesByStudent(session.sub);
    }

    if (!q.archived) courses = courses.filter(c => !c.isArchived);
    if (q.subject)   courses = courses.filter(c => c.subject.toLowerCase().includes(q.subject!.toLowerCase()));
    if (q.search)    courses = courses.filter(c =>
      c.title.toLowerCase().includes(q.search!.toLowerCase()) ||
      c.code.toLowerCase().includes(q.search!.toLowerCase()),
    );

    const page  = q.page  as number;
    const limit = q.limit as number;
    const total = courses.length;
    return ok({ courses: courses.slice((page - 1) * limit, page * limit), pagination: paginate(total, page, limit) });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body     = await parseBody(request, createSchema);
    const schoolId = session.schoolId;
    if (!schoolId) return { status: 400, body: { error: 'No school context' } };

    // Production: persist to DB
    if (!isDev()) {
      const { db } = await import('@/lib/db');

      // Resolve or create default term if none provided
      let termId = body.termId;
      if (!termId) {
        const currentTerm = await db.academicTerm.findFirst({
          where: { schoolId, isCurrent: true },
          select: { id: true },
        });
        termId = currentTerm?.id;
      }

      const course = await db.course.create({
        data: {
          schoolId,
          termId:        termId ?? undefined,
          departmentId:  body.departmentId ?? undefined,
          code:          body.code,
          title:         body.title,
          description:   body.description ?? null,
          subject:       body.subject,
          gradeLevel:    body.gradeLevel ?? null,
          credits:       body.credits ?? 1.0,
          maxEnrollment: body.maxEnrollment ?? 30,
          room:          body.room ?? null,
          isPublished:   false,
          isArchived:    false,
        },
      });

      // Auto-assign creator as primary teacher
      await db.teacherCourseMap.create({
        data: { teacherId: session.sub, courseId: course.id, isPrimary: true },
      }).catch(() => {/* non-fatal if TeacherCourseMap doesn't exist yet */});

      return created(course);
    }

    // Dev / demo: in-memory
    const course: Course = {
      id:            crypto.randomUUID(),
      schoolId,
      termId:        body.termId       ?? '00000000-0000-0000-0000-000000000088',
      departmentId:  body.departmentId ?? null,
      code:          body.code,
      title:         body.title,
      description:   body.description ?? null,
      subject:       body.subject,
      gradeLevel:    body.gradeLevel ?? null,
      credits:       body.credits ?? 1.0,
      maxEnrollment: body.maxEnrollment ?? 30,
      room:          body.room ?? null,
      schedule:      [],
      isPublished:   false,
      isArchived:    false,
      coverImageUrl: null,
      syllabus:      null,
      createdAt:     new Date().toISOString(),
      updatedAt:     new Date().toISOString(),
    };
    COURSES.push(course);
    return created(course);
  });
}
