import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole, hasRole } from '@/lib/rbac/check';
import { getParentDashboard, getMockParentDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';
import { logger } from '@/lib/logger';
import { writeAuditLog } from '@/lib/audit';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertRole(session, 'parent', 'school_admin', 'super_admin', 'counselor');

    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get('studentId');

    if (!studentId) {
      return NextResponse.json(err('studentId query param is required'), { status: 400 });
    }

    // Enforce parent-child scope: parents can only view students linked to them in DB.
    // Admins and counselors may view any student in their school.
    if (hasRole(session, 'parent') && !hasRole(session, 'school_admin', 'super_admin', 'counselor')) {
      const { db } = await import('@/lib/db');
      const link = await db.studentParentMap.findUnique({
        where: { studentId_parentId: { studentId, parentId: session.sub } },
        select: { id: true },
      });
      if (!link) return NextResponse.json(err('Forbidden'), { status: 403 });
    }

    if (!session.schoolId) {
      return NextResponse.json(err('No active school context'), { status: 403 });
    }

    // FERPA: log access to student data
    await writeAuditLog({
      schoolId: session.schoolId,
      actorId: session.sub,
      targetId: studentId,
      resource: 'parent_dashboard',
      action: 'read',
      request: req,
    });

    try {
      const data = await getParentDashboard(studentId, session.schoolId);
      return ok(data);
    } catch (e) {
      logger.warn('Parent dashboard real query failed', {
        error: e instanceof Error ? e.message : String(e),
      });
      if (process.env.NEXT_PUBLIC_DEMO_MODE === 'true') {
        return ok(getMockParentDashboard(studentId));
      }
      return NextResponse.json(err('Dashboard data unavailable'), { status: 503 });
    }
  } catch (e) {
    logger.error('Request failed', { error: e instanceof Error ? e.message : String(e) });
    return NextResponse.json(err('Internal server error'), { status: 500 });
  }
}
