import { NextRequest } from 'next/server';
import { z } from 'zod';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { analyzeStandardsMastery } from '@/lib/intelligence/standards-mastery-engine';

export const runtime = 'nodejs';

const querySchema = z.object({
  studentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.standards_mastery',
      rateLimitMax: 120,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const query = querySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );

    const result = await analyzeStandardsMastery({
      schoolId: guarded.ctx.schoolId,
      studentId: query.studentId,
      courseId: query.courseId,
    });

    return ok(result);
  });
}
