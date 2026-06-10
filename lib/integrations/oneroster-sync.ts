import { db } from '@/lib/db';
import type { IntegrationContext, IntegrationResult } from './types';

type OneRosterUser = {
  sourcedId: string;
  enabledUser?: boolean;
  username?: string;
  givenName?: string;
  familyName?: string;
  email?: string;
  role?: string;
  agents?: Array<{ sourcedId: string }>;
};

type OneRosterClass = {
  sourcedId: string;
  title: string;
  classCode?: string;
  course?: { sourcedId?: string };
  school?: { sourcedId?: string };
  terms?: Array<{ sourcedId: string }>;
};

type OneRosterEnrollment = {
  sourcedId: string;
  user: { sourcedId: string };
  class: { sourcedId: string };
  role: 'student' | 'teacher' | string;
  beginDate?: string;
  endDate?: string;
};

export type OneRosterSnapshot = {
  users?: OneRosterUser[];
  classes?: OneRosterClass[];
  enrollments?: OneRosterEnrollment[];
};

function roleName(role?: string): 'student' | 'teacher' | 'parent' | 'guest' {
  if (role === 'student') return 'student';
  if (role === 'teacher') return 'teacher';
  if (role === 'parent' || role === 'guardian') return 'parent';
  return 'guest';
}

export async function reconcileOneRosterSnapshot(
  context: IntegrationContext,
  snapshot: OneRosterSnapshot,
): Promise<IntegrationResult> {
  const schoolId = context.schoolId;
  const now = new Date();

  const users = snapshot.users ?? [];
  const classes = snapshot.classes ?? [];
  const enrollments = snapshot.enrollments ?? [];

  const summary = {
    usersSeen: users.length,
    usersUpserted: 0,
    classesSeen: classes.length,
    coursesUpserted: 0,
    enrollmentsSeen: enrollments.length,
    enrollmentsUpserted: 0,
    teacherMapsUpserted: 0,
    skipped: [] as Array<{ type: string; sourcedId?: string; reason: string }>,
  };

  const userIdBySourcedId = new Map<string, string>();
  const courseIdByClassSourcedId = new Map<string, string>();

  await db.$transaction(async (tx: typeof db) => {
    for (const item of users) {
      if (!item.sourcedId || !item.email) {
        summary.skipped.push({ type: 'user', sourcedId: item.sourcedId, reason: 'missing sourcedId or email' });
        continue;
      }

      const user = await tx.user.upsert({
        where: { email: item.email.toLowerCase() },
        update: {
          firstName: item.givenName ?? undefined,
          lastName: item.familyName ?? undefined,
          isActive: item.enabledUser ?? true,
          updatedAt: now,
        },
        create: {
          email: item.email.toLowerCase(),
          firstName: item.givenName ?? item.username ?? 'Unknown',
          lastName: item.familyName ?? 'User',
          isActive: item.enabledUser ?? true,
        },
        select: { id: true },
      });

      await tx.schoolUser.upsert({
        where: { schoolId_userId: { schoolId, userId: user.id } },
        update: { sisId: item.sourcedId, isActive: item.enabledUser ?? true },
        create: { schoolId, userId: user.id, sisId: item.sourcedId, isActive: item.enabledUser ?? true },
      });

      userIdBySourcedId.set(item.sourcedId, user.id);
      summary.usersUpserted += 1;
    }

    for (const item of classes) {
      if (!item.sourcedId || !item.title) {
        summary.skipped.push({ type: 'class', sourcedId: item.sourcedId, reason: 'missing sourcedId or title' });
        continue;
      }

      const course = await tx.course.upsert({
        where: {
          schoolId_code: {
            schoolId,
            code: item.classCode ?? item.sourcedId,
          },
        },
        update: {
          title: item.title,
          subject: 'Imported',
          updatedAt: now,
        },
        create: {
          schoolId,
          code: item.classCode ?? item.sourcedId,
          title: item.title,
          subject: 'Imported',
          isPublished: false,
        },
        select: { id: true },
      });

      courseIdByClassSourcedId.set(item.sourcedId, course.id);
      summary.coursesUpserted += 1;
    }

    for (const item of enrollments) {
      const userId = userIdBySourcedId.get(item.user?.sourcedId);
      const courseId = courseIdByClassSourcedId.get(item.class?.sourcedId);

      if (!userId || !courseId) {
        summary.skipped.push({
          type: 'enrollment',
          sourcedId: item.sourcedId,
          reason: 'missing mapped user or course',
        });
        continue;
      }

      if (roleName(item.role) === 'teacher') {
        await tx.teacherCourseMap.upsert({
          where: {
            teacherId_courseId: { teacherId: userId, courseId },
          },
          update: { role: 'teacher' },
          create: { teacherId: userId, courseId, role: 'teacher' },
        });
        summary.teacherMapsUpserted += 1;
        continue;
      }

      if (roleName(item.role) === 'student') {
        const term = await tx.academicTerm.findFirst({
          where: { schoolId, isCurrent: true },
          select: { id: true },
        });

        if (!term) {
          summary.skipped.push({
            type: 'enrollment',
            sourcedId: item.sourcedId,
            reason: 'no current academic term',
          });
          continue;
        }

        await tx.enrollment.upsert({
          where: {
            studentId_courseId_termId: {
              studentId: userId,
              courseId,
              termId: term.id,
            },
          },
          update: { status: 'active' },
          create: {
            studentId: userId,
            courseId,
            termId: term.id,
            status: 'active',
          },
        });

        summary.enrollmentsUpserted += 1;
      }
    }
  });

  if (context.integrationId) {
    await db.integrationSyncRun.create({
      data: {
        schoolId,
        integrationId: context.integrationId,
        type: 'oneroster',
        operation: 'reconcile',
        status: 'completed',
        result: summary,
        startedAt: now,
        finishedAt: new Date(),
      },
    });
  }

  return {
    ok: true,
    provider: 'oneroster',
    operation: 'reconcile',
    message: 'OneRoster snapshot reconciled',
    data: summary,
    finishedAt: new Date().toISOString(),
  };
}
