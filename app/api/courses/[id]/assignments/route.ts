/**
 * GET  /api/courses/[id]/assignments   — list published assignments
 * POST /api/courses/[id]/assignments   — create assignment (teacher/admin)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { getCourseById } from '@/lib/data/courses';
import { ASSIGNMENTS, getAssignmentsByCourse, type Assignment, type AssignmentType } from '@/lib/data/assessments';

const TYPES = ['HOMEWORK','QUIZ','TEST','PROJECT','LAB','DISCUSSION','ESSAY','EXTRA_CREDIT'] as const;

const createSchema = z.object({
  title:          z.string().min(1).max(256),
  description:    z.string().max(5000).optional(),
  type:           z.enum(TYPES),
  category:       z.string().default('classwork'),
  pointsPossible: z.number().min(0).max(1000),
  weight:         z.number().min(0).max(10).default(1.0),
  dueAt:          z.string().datetime().nullable().optional(),
  availableFrom:  z.string().datetime().nullable().optional(),
  allowLateSubmit: z.boolean().default(true),
  latePenaltyPct: z.number().min(0).max(100).default(0),
  submissionType: z.string().default('online_text'),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    await requireSession();
    const { id } = await params;
    if (!getCourseById(id)) return notFound('Course');
    return ok(getAssignmentsByCourse(id));
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'assignment', 'write', 'school');

    const { id }  = await params;
    if (!getCourseById(id)) return notFound('Course');

    const body    = await parseBody(req, createSchema);
    const assignment: Assignment = {
      id:             crypto.randomUUID(),
      courseId:       id,
      title:          body.title,
      description:    body.description ?? null,
      type:           body.type as AssignmentType,
      category:       body.category ?? 'classwork',
      pointsPossible: body.pointsPossible,
      weight:         body.weight ?? 1.0,
      dueAt:          body.dueAt ?? null,
      availableFrom:  body.availableFrom ?? null,
      lockAt:         null,
      allowLateSubmit: body.allowLateSubmit ?? true,
      latePenaltyPct: body.latePenaltyPct ?? 0,
      submissionType: body.submissionType ?? 'online_text',
      isPublished:    false,
      createdAt:      new Date().toISOString(),
      updatedAt:      new Date().toISOString(),
    };

    ASSIGNMENTS.push(assignment);
    return created(assignment);
  });
}
