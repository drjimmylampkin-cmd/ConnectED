import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getStudentSelfDashboard, getMockStudentSelfDashboard } from '@/lib/analytics/k12-dashboards';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET(_req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });
    if (!session.schoolId) return NextResponse.json(err('Forbidden'), { status: 403 });
    try {
      const data = await getStudentSelfDashboard(session.sub, session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('student-self dashboard real query failed', { error: e instanceof Error ? e.message : String(e) });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockStudentSelfDashboard());
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
