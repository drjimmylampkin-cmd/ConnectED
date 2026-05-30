import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole } from '@/lib/rbac/check';
import { getTeacherDashboard, getMockTeacherDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertRole(session, 'teacher', 'school_admin', 'super_admin');

    if (!session.schoolId) {
      return NextResponse.json(err('No active school context'), { status: 403 });
    }

    try {
      const data = await getTeacherDashboard(session.sub, session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('Teacher dashboard real query failed', {
        error: e instanceof Error ? e.message : String(e),
      });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockTeacherDashboard());
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
