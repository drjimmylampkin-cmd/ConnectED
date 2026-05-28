import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { handleError, ok, err } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { IntegrationConfigError } from '@/lib/integrations/types';
import { enqueueLongRunningIntegrationOperation, isIntegrationType } from '@/lib/integrations/registry';
const bodySchema = z.object({ operation: z.enum(['sync', 'import', 'send', 'action']).default('sync'), payload: z.unknown().optional() });

export async function POST(request: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    return await handleError(async () => {
      const session = await requireSession();
      assertCan(session, 'school', 'manage', 'school');
      if (!session.schoolId) {
        return NextResponse.json(err('School context required'), { status: 400 });
      }
      const { type } = await params;
      if (!isIntegrationType(type)) return NextResponse.json({ ok: false, error: 'Unsupported integration type' }, { status: 400 });
      const body = await parseBody(request, bodySchema);
      const job = await enqueueLongRunningIntegrationOperation({ schoolId: session.schoolId, type, operation: body.operation ?? 'sync', payload: body.payload, actorId: session.sub });
      return ok({ queued: true, jobId: job.id, type, operation: body.operation ?? 'sync' }, 202);
    });
  } catch (err) {
    if (err instanceof IntegrationConfigError) return NextResponse.json({ ok: false, error: err.message }, { status: err.statusCode });
    throw err;
  }
}
