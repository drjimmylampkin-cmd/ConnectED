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
import { db } from '@/lib/db';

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

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const session   = await requireSession();
    const q         = parseQuery(request.nextUrl.searchParams, querySchema);
    const schoolId  = session.schoolId ?? '00000000-0000-0000-0000-000000000099';
    const roles     = session.roles as string[];

    // Build where clause based on role
    type WhereClause = {
      schoolId: string;
      isArchived: boolean;
      isPublished?: boolean;
      subject?: { contains: string; mode: 'insensitive' };
      OR?: Array<{ title?: { contains: string; mode: 'insensitive' }; code?: { contains: string; mode: 'insensitive' } }>;
      teachers?: { some: { teacherId: string } };
      enrollments?: { some: { studentId: string; status: string } };
    };

    const where: WhereClause = {
      schoolId,
      isArchived: q.archived as boolean,
    };

    if (roles.includes('teacher')) {
      where.teachers = { some: { teacherId: session.sub } };
    } else if (!roles.includes('super_admin') && !roles.includes('school_admin')) {
      where.enrollments = { some: { studentId: session.sub, status: 'ACTIVE' } };
    }

    if (q.subject) where.subject = { contains: q.subject as string, mode: 'insensitive' };
    if (q.search) {
      where.OR = [
        { title: { contains: q.search as string, mode: 'insensitive' } },
        { code:  { contains: q.search as string, mode: 'insensitive' } },
      ];
    }

    const page  = q.page  as number;
    const limit = q.limit as number;

    const [total, courses] = await Promise.all([
      db.course.count({ where }),
      db.course.findMany({
        where,
        orderBy: { title: 'asc' },
        skip:  (page - 1) * limit,
        take:  limit,
        select: {
          id: true, schoolId: true, termId: true, departmentId: true,
          code: true, title: true, description: true, subject: true,
          gradeLevel: true, credits: true, maxEnrollment: true, room: true,
          schedule: true, isPublished: true, isArchived: true,
          coverImageUrl: true, syllabus: true, createdAt: true, updatedAt: true,
        },
      }),
    ]);

    return ok({ courses, pagination: paginate(total, page, limit) });
  });
}

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const session  = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const body     = await parseBody(request, createSchema);
    const schoolId = session.schoolId ?? '00000000-0000-0000-0000-000000000099';

    const course = await db.course.create({
      data: {
        schoolId,
        termId:        body.termId       ?? '00000000-0000-0000-0000-000000000088',
        departmentId:  body.departmentId ?? null,
        code:          body.code,
        title:         body.title,
        description:   body.description ?? null,
        subject:       body.subject,
        gradeLevel:    body.gradeLevel   ?? null,
        credits:       body.credits      ?? 1.0,
        maxEnrollment: body.maxEnrollment ?? 30,
        room:          body.room         ?? null,
        schedule:      [],
        isPublished:   false,
        isArchived:    false,
      },
    });

    return created(course);
  });
}
