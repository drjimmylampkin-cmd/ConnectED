import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { hasRole } from '@/lib/rbac/check';
import { getStandardsMasteryDashboard, getMockStandardsMasteryDashboard } from '@/lib/analytics/k12-dashboards';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });
    if (!hasRole(session, 'teacher', 'school_admin', 'super_admin', 'counselor')) {
      return NextResponse.json(err('Forbidden'), { status: 403 });
    }
    if (!session.schoolId) return NextResponse.json(err('Forbidden'), { status: 403 });
    const { searchParams } = new URL(req.url);
    const subject = searchParams.get('subject') ?? 'Math';
    const gradeLevel = Number(searchParams.get('gradeLevel') ?? '9');
    try {
      const data = await getStandardsMasteryDashboard(session.schoolId, subject, gradeLevel);
      return ok(data);
    } catch (e) {
      logger.warn('standards-mastery dashboard real query failed', { error: e instanceof Error ? e.message : String(e) });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockStandardsMasteryDashboard());
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
