import { NextResponse } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { handleError, ok, err } from '@/lib/api/response';
import { checkIntegrationHealth } from '@/lib/integrations/health';
import { isIntegrationType } from '@/lib/integrations/registry';

export async function POST(_request: Request, { params }: { params: Promise<{ type: string }> }) {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'school', 'manage', 'school');
    if (!session.schoolId) {
      return NextResponse.json(err('School context required'), { status: 400 });
    }
    const { type } = await params;
    if (!isIntegrationType(type)) return NextResponse.json({ ok: false, error: 'Unsupported integration type' }, { status: 400 });
    const health = await checkIntegrationHealth(session.schoolId, type, session.sub);
    return ok(health, health.status === 'missing_config' ? 503 : 200);
  });
}
