/**
 * GET   /api/assignments/[id]/submissions   — list submissions (teacher/admin)
 * POST  /api/assignments/[id]/submissions   — submit (student)
 * PATCH /api/assignments/[id]/submissions   — grade (teacher)
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, created, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { computeSubmissionGrade } from '@/lib/grades/compute';
import {
  notifyAssignmentGraded,
  notifySubmissionReturned,
} from '@/lib/notifications/fanout';

export const runtime = 'nodejs';

const paramsSchema = z.object({
  id: z.string().uuid(),
});

const submitSchema = z.object({
  body: z.string().min(1).max(50_000).optional(),
  fileKeys: z.array(z.string()).max(10).default([]),
});

const gradeSchema = z.object({
  submissionId: z.string().uuid(),
  score: z.number().min(0).max(10_000),
  feedback: z.string().max(5000).optional(),
  status: z.enum(['GRADED', 'RETURNED', 'EXCUSED']).default('GRADED'),
});

type Ctx = { params: Promise<{ id: string }> };

async function assertAssignmentInSchool(assignmentId: string, schoolId: string) {
  return db.assignment.findFirst({
    where: { id: assignmentId, course: { schoolId } },
  });
}

async function nextAttemptNumber(assignmentId: string, studentId: string) {
  const latest = await db.submission.findFirst({
    where: { assignmentId, studentId },
    orderBy: { attemptNumber: 'desc' },
    select: { attemptNumber: true },
  });
  return (latest?.attemptNumber ?? 0) + 1;
}

export async function GET(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'submission',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);

    const assignment = await assertAssignmentInSchool(id, guarded.ctx.schoolId);
    if (!assignment) {
      return NextResponse.json(err('Assignment not found'), { status: 404 });
    }

    const submissions = await db.submission.findMany({
      where: { assignmentId: id },
      orderBy: { submittedAt: 'desc' },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    return ok({ submissions, total: submissions.length });
  });
}

export async function POST(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'submission',
      action: 'create',
      scope: 'own',
      requireSchool: true,
      rateLimitKey: 'submission.create',
      rateLimitMax: 30,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const body = submitSchema.parse(await request.json());

    const assignment = await assertAssignmentInSchool(id, guarded.ctx.schoolId);
    if (!assignment) {
      return NextResponse.json(err('Assignment not found'), { status: 404 });
    }

    const now = new Date();
    const isLate = assignment.dueAt ? now > assignment.dueAt : false;
    const attemptNumber = await nextAttemptNumber(id, guarded.ctx.session.sub);

    const submission = await db.submission.create({
      data: {
        assignmentId: id,
        studentId: guarded.ctx.session.sub,
        attemptNumber,
        status: isLate ? 'LATE' : 'SUBMITTED',
        body: body.body ?? null,
        fileKeys: body.fileKeys,
        submittedAt: now,
        isLate,
      },
    });

    return created(submission);
  });
}

export async function PATCH(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'submission',
      action: 'grade',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { id } = paramsSchema.parse(await params);
    const body = gradeSchema.parse(await request.json());

    const assignment = await assertAssignmentInSchool(id, guarded.ctx.schoolId);
    if (!assignment) {
      return NextResponse.json(err('Assignment not found'), { status: 404 });
    }

    const existing = await db.submission.findFirst({
      where: { id: body.submissionId, assignmentId: id },
    });
    if (!existing) {
      return NextResponse.json(err('Submission not found'), { status: 404 });
    }

    const maxScore = Number(assignment.pointsPossible);
    const clamped = Math.min(body.score, maxScore);

    const grade = computeSubmissionGrade({
      score: clamped,
      maxScore,
      latePenaltyPct: Number(assignment.latePenaltyPct),
      isLate: existing.isLate,
    });

    const updated = await db.submission.update({
      where: { id: existing.id },
      data: {
        score: clamped,
        feedback: body.feedback ?? existing.feedback,
        status: body.status,
        gradedAt: new Date(),
        gradedBy: guarded.ctx.session.sub,
      },
    });

    if (body.status === 'RETURNED') {
      await notifySubmissionReturned({
        studentId: existing.studentId,
        submissionId: existing.id,
        assignmentTitle: assignment.title,
      });
    } else if (body.status === 'GRADED') {
      await notifyAssignmentGraded({
        studentId: existing.studentId,
        submissionId: existing.id,
        assignmentTitle: assignment.title,
      });
    }

    return ok({ ...updated, grade });
  });
}
