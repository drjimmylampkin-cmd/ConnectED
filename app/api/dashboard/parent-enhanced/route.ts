import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { hasRole } from '@/lib/rbac/check';
import { getParentDashboardEnhanced, getMockParentDashboardEnhanced } from '@/lib/analytics/k12-dashboards';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });
    if (!hasRole(session, 'parent', 'school_admin', 'super_admin')) {
      return NextResponse.json(err('Forbidden'), { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId') ?? session.sub;

    if (!session.schoolId) return NextResponse.json(err('Forbidden'), { status: 403 });
    try {
      const data = await getParentDashboardEnhanced(studentId, session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('parent-enhanced dashboard real query failed', { error: e instanceof Error ? e.message : String(e) });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockParentDashboardEnhanced(studentId));
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
