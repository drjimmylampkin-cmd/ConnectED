/**
 * GET /api/admin/analytics
 *
 * Returns summary analytics for the school dashboard:
 *   - Active users today / this week
 *   - Submission counts
 *   - Top events
 *   - Risk tier distribution
 */

import { requireSession } from '@/lib/auth/session';
import { assertCan } from '@/lib/rbac/check';
import { requireSessionSchoolId } from '@/lib/tenant';
import { ok, handleError } from '@/lib/api/response';
import { getEvents } from '@/lib/analytics/track';

export async function GET() {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'analytics', 'read', 'school');

    const schoolId = requireSessionSchoolId(session);
    const now      = new Date();
    const today    = new Date(now); today.setHours(0, 0, 0, 0);
    const weekAgo  = new Date(now.getTime() - 7 * 86_400_000);

    const allEvents   = getEvents({ schoolId, limit: 5000 });
    const todayEvents = allEvents.filter(e => new Date(e.occurredAt) >= today);
    const weekEvents  = allEvents.filter(e => new Date(e.occurredAt) >= weekAgo);

    // Unique active users
    const activeToday  = new Set(todayEvents.map(e => e.userId)).size;
    const activeWeek   = new Set(weekEvents.map(e => e.userId)).size;

    // Top event types this week
    const eventCounts: Record<string, number> = {};
    for (const e of weekEvents) eventCounts[e.event] = (eventCounts[e.event] ?? 0) + 1;
    const topEvents = Object.entries(eventCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([event, count]) => ({ event, count }));

    // Mock aggregate metrics (would come from DB in production)
    return ok({
      school: { id: schoolId, name: 'Abraham Lincoln High School' },
      period: { from: weekAgo.toISOString(), to: now.toISOString() },
      users: {
        total: 6,
        activeToday,
        activeWeek,
        byRole: { student: 2, teacher: 2, school_admin: 1, parent: 1 },
      },
      courses: { total: 3, published: 3, archived: 0 },
      submissions: {
        total:   2,
        graded:  2,
        pending: 0,
        late:    0,
      },
      risk: {
        low:      1,
        medium:   1,
        high:     0,
        critical: 0,
      },
      topEvents,
      recentActivity: weekEvents.slice(-20).reverse(),
    });
  });
}
