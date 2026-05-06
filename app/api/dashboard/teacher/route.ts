import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { assertRole } from '@/lib/rbac/check';
import { getTeacherDashboard, getMockTeacherDashboard } from '@/lib/analytics/dashboard';
import { ok, err } from '@/lib/api/response';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json(err('Unauthorized'), { status: 401 });

    assertRole(session, 'teacher', 'school_admin', 'super_admin');

    try {
      const data = await getTeacherDashboard(session.userId, session.schoolId ?? '');
      return ok(data);
    } catch {
      if (process.env.NODE_ENV === 'production') throw new Error('Dashboard data unavailable');
      return ok(getMockTeacherDashboard());
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Internal server error';
    return NextResponse.json(err(message), { status: 500 });
  }
}
