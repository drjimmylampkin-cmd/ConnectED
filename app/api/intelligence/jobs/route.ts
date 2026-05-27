import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { enqueueIntelligenceJob } from '@/lib/jobs/intelligence-queue';

export const runtime = 'nodejs';

const bodySchema = z.object({
  jobName: z.enum(['business-intelligence', 'academic-intelligence', 'student-risk', 'agent-run']),
  studentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  agentKey: z.string().optional(),
  goal: z.string().optional(),
  payload: z.record(z.unknown()).default({}),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.jobs',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());

    const job = await enqueueIntelligenceJob(body.jobName, {
      schoolId: guarded.ctx.schoolId,
      userId: guarded.ctx.session.sub,
      studentId: body.studentId,
      courseId: body.courseId,
      agentKey: body.agentKey,
      goal: body.goal,
      payload: body.payload,
    });

    return ok({ jobId: job.id, name: job.name, status: 'queued' });
  });
}
