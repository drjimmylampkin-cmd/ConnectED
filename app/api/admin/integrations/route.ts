import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { handleError, ok, err } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { IntegrationConfigError } from '@/lib/integrations/types';
import { isIntegrationType, listIntegrationSummaries, saveIntegrationConfig } from '@/lib/integrations/registry';

const configSchema = z.object({
  type: z.string(),
  name: z.string().min(1).max(128).optional(),
  config: z.record(z.unknown()),
});

export async function GET() {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'school', 'manage', 'school');
    if (!session.schoolId) {
      return NextResponse.json(err('School context required'), { status: 400 });
    }
    return ok(await listIntegrationSummaries(session.schoolId));
  });
}

export async function POST(request: NextRequest) {
  try {
    return await handleError(async () => {
      const session = await requireSession();
      assertCan(session, 'school', 'manage', 'school');
      if (!session.schoolId) {
        return NextResponse.json(err('School context required'), { status: 400 });
      }
      const body = await parseBody(request, configSchema);
      if (!isIntegrationType(body.type)) return NextResponse.json({ ok: false, error: 'Unsupported integration type' }, { status: 400 });
      const integration = await saveIntegrationConfig({ schoolId: session.schoolId, type: body.type, name: body.name, config: body.config, actorId: session.sub });
      return ok({ id: integration.id, type: integration.type, status: integration.status, enabled: integration.isActive });
    });
  } catch (err) {
    if (err instanceof IntegrationConfigError) return NextResponse.json({ ok: false, error: err.message }, { status: err.statusCode });
    throw err;
  }
}
