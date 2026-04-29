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

const querySchema = paginationSchema.extend({
  subject:  z.string().optional(),
  search:   z.string().optional(),
  archived: z.coerce.boolean().default(false),
});

const createSchema = z.object({
  code:         z.string().min(1).max(32),
  title:        z.string().min(1).max(256),
  description:  z.string().max(2000).optional(),
  subject:      z.string().min(1).max(64),
  gradeLevel:   z.number().int().min(9).max(12).optional(),
  credits:      z.number().min(0.5).max(4).default(1.0),
  maxEnrollment: z.number().int().min(1).max(200).default(30),
  room:         z.string().max(32).optional(),
  termId:       z.string().uuid().optional(),
  departmentId: z.string().uuid().optional(),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    const q = parseQuery(request.nextUrl.searchParams, querySchema);

    let courses: Course[];

    // Role-aware filtering
    const roles = session.roles as string[];
    if (roles.includes('super_admin') || roles.includes('school_admin')) {
      courses = getCoursesBySchool(session.schoolId ?? '00000000-0000-0000-0000-000000000099');
    } else if (roles.includes('teacher')) {
      courses = getCoursesByTeacher(session.sub);
    } else {
      courses = getCoursesByStudent(session.sub);
    }

    // Filters
    if (!q.archived) courses = courses.filter(c => !c.isArchived);
    if (q.subject)   courses = courses.filter(c => c.subject.toLowerCase().includes(q.subject!.toLowerCase()));
    if (q.search)    courses = courses.filter(c =>
      c.title.toLowerCase().includes(q.search!.toLowerCase()) ||
      c.code.toLowerCase().includes(q.search!.toLowerCase()),
    );

    const page  = q.page  as number;
    const limit = q.limit as number;
    const total = courses.length;
    const start = (page - 1) * limit;
    const paginated = courses.slice(start, start + limit);

    return ok({ courses: paginated, pagination: paginate(total, page, limit) });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body = await parseBody(request, createSchema);
    const schoolId = session.schoolId ?? '00000000-0000-0000-0000-000000000099';

    const course: Course = {
      id:           crypto.randomUUID(),
      schoolId,
      termId:       body.termId       ?? '00000000-0000-0000-0000-000000000088',
      departmentId: body.departmentId ?? null,
      code:         body.code,
      title:        body.title,
      description:  body.description ?? null,
      subject:      body.subject,
      gradeLevel:   body.gradeLevel ?? null,
      credits:      body.credits ?? 1.0,
      maxEnrollment: body.maxEnrollment ?? 30,
      room:         body.room ?? null,
      schedule:     [],
      isPublished:  false,
      isArchived:   false,
      coverImageUrl: null,
      syllabus:     null,
      createdAt:    new Date().toISOString(),
      updatedAt:    new Date().toISOString(),
    };

    // TODO: await db.course.create({ data: { ...course, schedule: course.schedule } });
    COURSES.push(course);

    return created(course);
  });
}
