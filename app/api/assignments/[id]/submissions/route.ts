/**
 * GET   /api/assignments/[id]/submissions   — list submissions (teacher/admin)
 * POST  /api/assignments/[id]/submissions   — submit (student)
 * PATCH /api/assignments/[id]/submissions   — grade (teacher)
 */

import { NextRequest } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { can, assertCan } from '@/lib/rbac/check';
import { ok, created, notFound, conflict, forbidden, handleError } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { ASSIGNMENTS, SUBMISSIONS, getSubmissionsByAssignment, type Submission } from '@/lib/data/assessments';
import { rateLimit } from '@/lib/rate-limit';

const submitSchema = z.object({
  body:     z.string().min(1).max(50_000).optional(),
  fileKeys: z.array(z.string()).max(10).default([]),
});

const gradeSchema = z.object({
  submissionId: z.string().uuid(),
  score:        z.number().min(0).max(10_000),
  feedback:     z.string().max(5000).optional(),
  status:       z.enum(['GRADED', 'RETURNED', 'EXCUSED']).default('GRADED'),
});

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session  = await requireSession();
    assertCan(session, 'submission', 'read', 'school');

    const { id } = await params;
    const subs   = getSubmissionsByAssignment(id);
    return ok({ submissions: subs, total: subs.length });
  });
}

export async function POST(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    if (!can(session, 'submission', 'create', 'own')) return forbidden();

    const rl = await rateLimit('submissions.create', session.sub, { limit: 30, windowSec: 3600 });
    if (!rl.allowed) throw Object.assign(new Error('Too many requests'), { statusCode: 429 });

    const { id }       = await params;
    const assignment   = ASSIGNMENTS.find(a => a.id === id);
    if (!assignment)   return notFound('Assignment');

    const existing = SUBMISSIONS.find(s => s.assignmentId === id && s.studentId === session.sub && s.status !== 'GRADED');
    if (existing)  return conflict('You already have a pending submission for this assignment');

    const body       = await parseBody(req, submitSchema);
    const now        = new Date().toISOString();
    const isLate     = assignment.dueAt ? new Date() > new Date(assignment.dueAt) : false;

    const submission: Submission = {
      id:            crypto.randomUUID(),
      assignmentId:  id,
      studentId:     session.sub,
      status:        isLate ? 'LATE' : 'SUBMITTED',
      body:          body.body ?? null,
      submittedAt:   now,
      gradedAt:      null,
      gradedBy:      null,
      score:         null,
      feedback:      null,
      isLate,
      attemptNumber: 1,
      createdAt:     now,
      updatedAt:     now,
    };

    SUBMISSIONS.push(submission);
    return created(submission);
  });
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'submission', 'grade', 'school');

    const { id } = await params;
    const body   = await parseBody(req, gradeSchema);
    const sub    = SUBMISSIONS.find(s => s.id === body.submissionId && s.assignmentId === id);
    if (!sub)    return notFound('Submission');

    const assignment = ASSIGNMENTS.find(a => a.id === id);
    const maxScore   = assignment?.pointsPossible ?? Infinity;

    sub.score    = Math.min(body.score, maxScore);
    sub.feedback = body.feedback ?? sub.feedback;
    sub.status   = (body.status ?? 'GRADED') as typeof sub.status;
    sub.gradedAt = new Date().toISOString();
    sub.gradedBy = session.sub;
    sub.updatedAt = new Date().toISOString();

    return ok(sub);
  });
}
