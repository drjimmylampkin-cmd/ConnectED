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
import { db } from '@/lib/db';

export async function GET() {
  return handleError(async () => {
    const session = await requireSession();
    assertCan(session, 'analytics', 'read', 'school');

    const schoolId = requireSessionSchoolId(session);
    const now      = new Date();
    const today    = new Date(now); today.setHours(0, 0, 0, 0);
    const weekAgo  = new Date(now.getTime() - 7 * 86_400_000);

    const allEvents   = await getEvents({ schoolId, limit: 5000 });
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

    const [school, totalUsers, roleGroups, courseGroups, submissionGroups, riskGroups] = await Promise.all([
      db.school.findUnique({ where: { id: schoolId }, select: { id: true, name: true } }),
      db.schoolUser.count({ where: { schoolId, isActive: true } }),
      db.userRole.groupBy({
        by: ['roleId'],
        where: { schoolId },
        _count: { _all: true },
      }),
      db.course.groupBy({
        by: ['isPublished', 'isArchived'],
        where: { schoolId },
        _count: { _all: true },
      }),
      db.submission.groupBy({
        by: ['status', 'isLate'],
        where: { assignment: { course: { schoolId } } },
        _count: { _all: true },
      }),
      db.riskScore.groupBy({
        by: ['tier'],
        where: { schoolId },
        _count: { _all: true },
      }),
    ]);

    const roles = await db.role.findMany({
      where: { id: { in: roleGroups.map((g) => g.roleId) } },
      select: { id: true, name: true },
    });
    const roleNames = new Map(roles.map((role) => [role.id, role.name]));
    const byRole = Object.fromEntries(roleGroups.map((group) => [roleNames.get(group.roleId) ?? group.roleId, group._count._all]));

    const courses = {
      total: courseGroups.reduce((sum, group) => sum + group._count._all, 0),
      published: courseGroups.filter((group) => group.isPublished).reduce((sum, group) => sum + group._count._all, 0),
      archived: courseGroups.filter((group) => group.isArchived).reduce((sum, group) => sum + group._count._all, 0),
    };

    const submissions = {
      total: submissionGroups.reduce((sum, group) => sum + group._count._all, 0),
      graded: submissionGroups.filter((group) => group.status === 'GRADED').reduce((sum, group) => sum + group._count._all, 0),
      pending: submissionGroups.filter((group) => ['SUBMITTED', 'LATE'].includes(group.status)).reduce((sum, group) => sum + group._count._all, 0),
      late: submissionGroups.filter((group) => group.isLate || group.status === 'LATE').reduce((sum, group) => sum + group._count._all, 0),
    };

    const risk = { low: 0, medium: 0, high: 0, critical: 0, ...Object.fromEntries(riskGroups.map((group) => [group.tier, group._count._all])) };

    return ok({
      school: { id: schoolId, name: school?.name ?? 'Unknown school' },
      period: { from: weekAgo.toISOString(), to: now.toISOString() },
      users: {
        total: totalUsers,
        activeToday,
        activeWeek,
        byRole,
      },
      courses,
      submissions,
      risk,
      topEvents,
      recentActivity: weekEvents.slice(-20).reverse(),
    });
  });
}
