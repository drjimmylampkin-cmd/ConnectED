import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { handleError, ok, err } from '@/lib/api/response';
import { parseBody } from '@/lib/api/validate';
import { IntegrationConfigError } from '@/lib/integrations/types';
import { isIntegrationType, saveIntegrationConfig, setIntegrationEnabled } from '@/lib/integrations/registry';

const patchSchema = z.object({ enabled: z.boolean().optional(), name: z.string().min(1).max(128).optional(), config: z.record(z.unknown()).optional() });

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ type: string }> }) {
  try {
    return await handleError(async () => {
      const session = await requireSession();
      assertCan(session, 'school', 'manage', 'school');
      if (!session.schoolId) {
        return NextResponse.json(err('School context required'), { status: 400 });
      }
      const { type } = await params;
      if (!isIntegrationType(type)) return NextResponse.json({ ok: false, error: 'Unsupported integration type' }, { status: 400 });
      const body = await parseBody(request, patchSchema);
      if (body.config) await saveIntegrationConfig({ schoolId: session.schoolId, type, name: body.name, config: body.config, actorId: session.sub });
      if (typeof body.enabled === 'boolean') await setIntegrationEnabled({ schoolId: session.schoolId, type, enabled: body.enabled, actorId: session.sub });
      return ok({ type, updated: true });
    });
  } catch (err) {
    if (err instanceof IntegrationConfigError) return NextResponse.json({ ok: false, error: err.message }, { status: err.statusCode });
    throw err;
  }
}
