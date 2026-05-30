import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole } from '@/lib/rbac/check';
import { getEarlyWarningDashboard, getMockEarlyWarningDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertRole(session, 'counselor', 'school_admin', 'super_admin');

    if (!session.schoolId) {
      return NextResponse.json(err('No active school context'), { status: 403 });
    }

    await writeAuditLog({
      schoolId: session.schoolId,
      actorId: session.sub,
      resource: 'early_warning_dashboard',
      action: 'read',
      request: req,
    });

    try {
      const data = await getEarlyWarningDashboard(session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('Early-warning dashboard real query failed', {
        error: e instanceof Error ? e.message : String(e),
      });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockEarlyWarningDashboard(session.schoolId));
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
