import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { draftParentCommunication } from '@/lib/ai/parent-communication';

export const runtime = 'nodejs';

const bodySchema = z.object({
  studentId: z.string().uuid(),
  purpose: z.enum([
    'attendance',
    'missing_work',
    'risk',
    'integrity',
    'positive_update',
  ]),
});

export async function POST(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'message',
      action: 'write',
      scope: 'own',
      requireSchool: true,
      rateLimitKey: 'ai.parent_communication',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const body = bodySchema.parse(await request.json());

    const result = await draftParentCommunication({
      schoolId: guarded.ctx.schoolId,
      teacherId: guarded.ctx.session.sub,
      studentId: body.studentId,
      purpose: body.purpose,
    });

    return ok(result);
  });
}
