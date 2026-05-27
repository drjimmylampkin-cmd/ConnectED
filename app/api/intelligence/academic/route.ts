import { NextRequest } from 'next/server';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { ok, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';
import { runAcademicIntelligenceEngine } from '@/lib/intelligence/academic-engine';
import { rankRecommendations } from '@/lib/intelligence/recommendation-engine';

export const runtime = 'nodejs';

const querySchema = z.object({
  studentId: z.string().uuid().optional(),
  courseId: z.string().uuid().optional(),
  persist: z.enum(['true', 'false']).default('false'),
});

export async function GET(request: NextRequest) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
      rateLimitKey: 'intelligence.academic',
      rateLimitMax: 60,
      rateLimitWindowSec: 3600,
    });

    if (!guarded.ok) return guarded.response;

    const query = querySchema.parse(Object.fromEntries(request.nextUrl.searchParams.entries()));

    const result = await runAcademicIntelligenceEngine({
      schoolId: guarded.ctx.schoolId,
      studentId: query.studentId,
      courseId: query.courseId,
    });

    const recommendations = rankRecommendations({ insights: result.insights });

    if (query.persist === 'true') {
      await db.intelligenceSnapshot.create({
        data: {
          schoolId: guarded.ctx.schoolId,
          type: 'academic',
          subjectId: query.studentId ?? query.courseId ?? null,
          subjectType: query.studentId ? 'student' : query.courseId ? 'course' : 'school',
          metrics: result.metrics as unknown as Prisma.InputJsonValue,
          insights: result.insights as unknown as Prisma.InputJsonValue,
          provenance: result.provenance as unknown as Prisma.InputJsonValue,
          generatedBy: guarded.ctx.session.sub,
        },
      });
    }

    return ok({ ...result, recommendations });
  });
}
