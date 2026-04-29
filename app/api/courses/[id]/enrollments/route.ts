/**
 * GET  /api/courses/[id]/enrollments  — list enrolled students (teacher/admin)
 * POST /api/courses/[id]/enrollments  — enroll a student (admin)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, conflict, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { getCourseById } from '@/lib/data/courses';

interface Enrollment {
  id: string; studentId: string; courseId: string; termId: string;
  status: 'ACTIVE' | 'DROPPED' | 'COMPLETED' | 'WAITLISTED';
  enrolledAt: string; finalGrade: number | null; letterGrade: string | null;
  student: { id: string; firstName: string; lastName: string; email: string };
}

// In-memory store (mirrors seed data)
const ENROLLMENTS: Enrollment[] = [
  {
    id: crypto.randomUUID(),
    studentId: '00000000-0000-0000-0000-000000000001',
    courseId:  '00000000-0000-0000-0000-000000000031',
    termId:    '00000000-0000-0000-0000-000000000088',
    status: 'ACTIVE', enrolledAt: '2025-08-25T00:00:00.000Z',
    finalGrade: null, letterGrade: null,
    student: { id: '00000000-0000-0000-0000-000000000001', firstName: 'Jordan', lastName: 'Williams', email: 'student@cps.edu' },
  },
  {
    id: crypto.randomUUID(),
    studentId: '00000000-0000-0000-0000-000000000005',
    courseId:  '00000000-0000-0000-0000-000000000031',
    termId:    '00000000-0000-0000-0000-000000000088',
    status: 'ACTIVE', enrolledAt: '2025-08-25T00:00:00.000Z',
    finalGrade: null, letterGrade: null,
    student: { id: '00000000-0000-0000-0000-000000000005', firstName: 'Amara', lastName: 'Johnson', email: 'student2@cps.edu' },
  },
];

const enrollSchema = z.object({
  studentId: z.string().uuid(),
  termId:    z.string().uuid().optional(),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'read', 'school');

    const { id } = await params;
    if (!getCourseById(id)) return notFound('Course');

    const enrolled = ENROLLMENTS.filter(e => e.courseId === id && e.status === 'ACTIVE');
    return ok({ enrollments: enrolled, total: enrolled.length });
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'course', 'write', 'school');

    const { id }   = await params;
    const course   = getCourseById(id);
    if (!course) return notFound('Course');

    const body     = await parseBody(req, enrollSchema);
    const existing = ENROLLMENTS.find(e => e.studentId === body.studentId && e.courseId === id && e.status === 'ACTIVE');
    if (existing)  return conflict('Student is already enrolled');

    const enrollment: Enrollment = {
      id:          crypto.randomUUID(),
      studentId:   body.studentId,
      courseId:    id,
      termId:      body.termId ?? course.termId,
      status:      'ACTIVE',
      enrolledAt:  new Date().toISOString(),
      finalGrade:  null,
      letterGrade: null,
      student:     { id: body.studentId, firstName: 'Unknown', lastName: 'Student', email: '' },
    };

    ENROLLMENTS.push(enrollment);
    return created(enrollment);
  });
}
