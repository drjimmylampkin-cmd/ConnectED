import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole } from '@/lib/rbac/check';
import { getDistrictDashboard, getMockDistrictDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    // District view requires super-admin or a school admin (who sees only their district)
    assertRole(session, 'school_admin', 'super_admin');

    const { searchParams } = new URL(req.url);
    let district = searchParams.get('district');

    if (!district) {
      if (!session.schoolId) return NextResponse.json(err('district query param or active school context required'), { status: 400 });
      const { db } = await import('@/lib/db');
      const school = await db.school.findUnique({ where: { id: session.schoolId }, select: { district: true } });
      district = school?.district ?? null;
    }

    if (!district) return NextResponse.json(err('No district context'), { status: 400 });

    await writeAuditLog({
      schoolId: session.schoolId ?? null,
      actorId: session.sub,
      resource: 'district_dashboard',
      action: 'read',
      diff: { district },
      request: req,
    });

    try {
      const data = await getDistrictDashboard(district);
      return ok(data);
    } catch (e) {
      logger.warn('District dashboard real query failed', {
        error: e instanceof Error ? e.message : String(e),
      });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockDistrictDashboard(district));
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
