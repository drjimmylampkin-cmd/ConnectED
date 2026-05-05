import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole, hasRole } from '@/lib/rbac/check';
import { getParentDashboard, getMockParentDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';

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

    // Parents can only view their own linked children; admins/counselors can view any student
    if (!hasRole(session, 'school_admin', 'super_admin', 'counselor')) {
      // In production, verify parent-child relationship in DB
      // For now, trust the session for parent role
    }

    try {
      const data = await getParentDashboard(studentId, session.schoolId ?? '');
      return ok(data);
    } catch {
      if (process.env.NODE_ENV === 'production') throw new Error('Dashboard data unavailable');
      return ok(getMockParentDashboard(studentId));
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
