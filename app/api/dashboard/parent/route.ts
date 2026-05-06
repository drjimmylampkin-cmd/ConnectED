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
      const { db } = await import('@/lib/db');
      const link = await db.studentParentMap.findUnique({
        where: { studentId_parentId: { studentId, parentId: session.userId } },
        select: { id: true },
      });
      if (!link) return NextResponse.json(err('Forbidden'), { status: 403 });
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
