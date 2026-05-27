import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { ok, err, handleError } from '@/lib/api/response';
import { guardRoute } from '@/lib/api/route-guard';

export const runtime = 'nodejs';

type Ctx = { params: Promise<{ runId: string }> };

const paramsSchema = z.object({ runId: z.string().uuid() });

export async function GET(request: NextRequest, { params }: Ctx) {
  return handleError(async () => {
    const guarded = await guardRoute(request, {
      resource: 'analytics',
      action: 'read',
      scope: 'school',
      requireSchool: true,
    });

    if (!guarded.ok) return guarded.response;

    const { runId } = paramsSchema.parse(await params);

    const run = await db.aIAgentRun.findFirst({
      where: { id: runId, schoolId: guarded.ctx.schoolId },
      include: { agent: true, toolCalls: true },
    });

    if (!run) {
      return NextResponse.json(err('Agent run not found'), { status: 404 });
    }

    return ok(run);
  });
}
