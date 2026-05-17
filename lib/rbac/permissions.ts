/**
 * Permission matrix — defines every resource × action × scope combination.
 *
 * Resource   = domain object (course, user, grade, …)
 * Action     = operation (read, write, delete, publish, grade, …)
 * Scope      = "own" (only objects owned by the caller),
 *              "school" (any object in the caller's school),
 *              "global" (cross-school, super-admin only)
 *
 * Roles are additive: a user's effective permissions = union of all role sets.
 */

import type { RoleName, Permission, PermissionScope } from '@/types/auth';

// ─── factory ─────────────────────────────────────────────────────────────────

function p(resource: string, action: string, scope: PermissionScope = 'own'): Permission {
  return { resource, action, scope };
}

// ─── permission sets per resource ────────────────────────────────────────────

const COURSE = {
  readOwn:       p('course', 'read',    'own'),
  readSchool:    p('course', 'read',    'school'),
  write:         p('course', 'write',   'school'),
  delete:        p('course', 'delete',  'school'),
  publish:       p('course', 'publish', 'school'),
  readGlobal:    p('course', 'read',    'global'),
};

const USER = {
  readOwn:       p('user', 'read',   'own'),
  readSchool:    p('user', 'read',   'school'),
  writeOwn:      p('user', 'write',  'own'),
  writeSchool:   p('user', 'write',  'school'),
  deleteSchool:  p('user', 'delete', 'school'),
  readGlobal:    p('user', 'read',   'global'),
  writeGlobal:   p('user', 'write',  'global'),
};

const GRADE = {
  readOwn:       p('grade', 'read',  'own'),
  readSchool:    p('grade', 'read',  'school'),
  write:         p('grade', 'write', 'school'),
};

const SUBMISSION = {
  createOwn:     p('submission', 'create', 'own'),
  readOwn:       p('submission', 'read',   'own'),
  readSchool:    p('submission', 'read',   'school'),
  gradeSchool:   p('submission', 'grade',  'school'),
};

const ASSIGNMENT = {
  readOwn:       p('assignment', 'read',    'own'),
  readSchool:    p('assignment', 'read',    'school'),
  write:         p('assignment', 'write',   'school'),
  delete:        p('assignment', 'delete',  'school'),
  publish:       p('assignment', 'publish', 'school'),
};

const CONTENT = {
  readOwn:       p('content', 'read',    'own'),
  readSchool:    p('content', 'read',    'school'),
  write:         p('content', 'write',   'school'),
  delete:        p('content', 'delete',  'school'),
  publish:       p('content', 'publish', 'school'),
};

const ANNOUNCEMENT = {
  readOwn:       p('announcement', 'read',    'own'),
  readSchool:    p('announcement', 'read',    'school'),
  write:         p('announcement', 'write',   'school'),
  delete:        p('announcement', 'delete',  'school'),
};

const MESSAGE = {
  readOwn:       p('message', 'read',   'own'),
  writeOwn:      p('message', 'write',  'own'),
  readSchool:    p('message', 'read',   'school'),
};

const ANALYTICS = {
  readOwn:       p('analytics', 'read', 'own'),
  readSchool:    p('analytics', 'read', 'school'),
  readGlobal:    p('analytics', 'read', 'global'),
};

const SCHOOL = {
  read:          p('school', 'read',   'school'),
  write:         p('school', 'write',  'school'),
  readGlobal:    p('school', 'read',   'global'),
  writeGlobal:   p('school', 'write',  'global'),
};

const ROLE = {
  manage:        p('role', 'manage', 'school'),
  manageGlobal:  p('role', 'manage', 'global'),
};

const DISCUSSION = {
  readOwn:       p('discussion', 'read',     'own'),
  readSchool:    p('discussion', 'read',     'school'),
  writeOwn:      p('discussion', 'write',    'own'),
  writeSchool:   p('discussion', 'write',    'school'),
  moderate:      p('discussion', 'moderate', 'school'),
  deleteOwn:     p('discussion', 'delete',   'own'),
  deleteSchool:  p('discussion', 'delete',   'school'),
};

const INTEGRITY = {
  readOwn:       p('integrity', 'read',     'own'),
  readSchool:    p('integrity', 'read',     'school'),
  override:      p('integrity', 'override', 'school'),
  manageSchool:  p('integrity', 'manage',   'school'),
};

const LIBRARY = {
  readOwn:       p('library', 'read',   'own'),
  readSchool:    p('library', 'read',   'school'),
  write:         p('library', 'write',  'school'),
  delete:        p('library', 'delete', 'school'),
};

const WRITING = {
  useOwn:        p('writing', 'use',    'own'),
  manage:        p('writing', 'manage', 'school'),
};

const VIDEO = {
  joinOwn:       p('video', 'join',   'own'),
  joinSchool:    p('video', 'join',   'school'),
  host:          p('video', 'host',   'school'),
  manage:        p('video', 'manage', 'school'),
};

const ATTENDANCE = {
  readOwn:       p('attendance', 'read',  'own'),
  readSchool:    p('attendance', 'read',  'school'),
  write:         p('attendance', 'write', 'school'),
};

const NOTIFICATION = {
  readOwn:       p('notification', 'read',  'own'),
  writeOwn:      p('notification', 'write', 'own'),
};

const BEHAVIOR = {
  readOwn:       p('behavior', 'read',  'own'),
  readSchool:    p('behavior', 'read',  'school'),
  write:         p('behavior', 'write', 'school'),
  delete:        p('behavior', 'delete', 'school'),
};

const MTSS = {
  readOwn:       p('mtss', 'read',  'own'),
  readSchool:    p('mtss', 'read',  'school'),
  write:         p('mtss', 'write', 'school'),
  delete:        p('mtss', 'delete', 'school'),
};

const RISK = {
  readOwn:       p('risk', 'read',  'own'),
  readSchool:    p('risk', 'read',  'school'),
  write:         p('risk', 'write', 'school'),
};

const AUDIT = {
  readSchool:    p('audit', 'read', 'school'),
  readGlobal:    p('audit', 'read', 'global'),
};

// ─── role → permission map ────────────────────────────────────────────────────

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  super_admin: [
    ...Object.values(COURSE),
    ...Object.values(USER),
    ...Object.values(GRADE),
    ...Object.values(SUBMISSION),
    ...Object.values(ASSIGNMENT),
    ...Object.values(CONTENT),
    ...Object.values(ANNOUNCEMENT),
    ...Object.values(MESSAGE),
    ...Object.values(ANALYTICS),
    ...Object.values(SCHOOL),
    ...Object.values(ROLE),
    ...Object.values(DISCUSSION),
    ...Object.values(INTEGRITY),
    ...Object.values(LIBRARY),
    ...Object.values(WRITING),
    ...Object.values(VIDEO),
    ...Object.values(ATTENDANCE),
    ...Object.values(NOTIFICATION),
    ...Object.values(BEHAVIOR),
    ...Object.values(MTSS),
    ...Object.values(RISK),
    ...Object.values(AUDIT),
  ],

  school_admin: [
    COURSE.readSchool, COURSE.write, COURSE.delete, COURSE.publish,
    USER.readSchool, USER.writeSchool, USER.deleteSchool,
    GRADE.readSchool,
    SUBMISSION.readSchool,
    ASSIGNMENT.readSchool, ASSIGNMENT.write, ASSIGNMENT.delete, ASSIGNMENT.publish,
    CONTENT.readSchool, CONTENT.write, CONTENT.delete, CONTENT.publish,
    ANNOUNCEMENT.readSchool, ANNOUNCEMENT.write, ANNOUNCEMENT.delete,
    MESSAGE.readSchool,
    ANALYTICS.readSchool,
    SCHOOL.read, SCHOOL.write,
    ROLE.manage,
    DISCUSSION.readSchool, DISCUSSION.writeSchool, DISCUSSION.moderate, DISCUSSION.deleteSchool,
    INTEGRITY.readSchool, INTEGRITY.override, INTEGRITY.manageSchool,
    LIBRARY.readSchool, LIBRARY.write, LIBRARY.delete,
    WRITING.useOwn, WRITING.manage,
    VIDEO.joinSchool, VIDEO.host, VIDEO.manage,
    ATTENDANCE.readSchool, ATTENDANCE.write,
    NOTIFICATION.readOwn, NOTIFICATION.writeOwn,
    BEHAVIOR.readSchool, BEHAVIOR.write, BEHAVIOR.delete,
    MTSS.readSchool, MTSS.write, MTSS.delete,
    RISK.readSchool, RISK.write,
    AUDIT.readSchool,
  ],

  teacher: [
    COURSE.readOwn,
    USER.readOwn, USER.writeOwn,
    USER.readSchool,
    GRADE.readSchool, GRADE.write,
    SUBMISSION.readSchool, SUBMISSION.gradeSchool,
    ASSIGNMENT.readSchool, ASSIGNMENT.write, ASSIGNMENT.delete, ASSIGNMENT.publish,
    CONTENT.readSchool, CONTENT.write, CONTENT.delete, CONTENT.publish,
    ANNOUNCEMENT.readOwn, ANNOUNCEMENT.write,
    MESSAGE.readOwn, MESSAGE.writeOwn,
    ANALYTICS.readOwn,
    DISCUSSION.readSchool, DISCUSSION.writeOwn, DISCUSSION.moderate, DISCUSSION.deleteOwn,
    INTEGRITY.readSchool, INTEGRITY.override,
    LIBRARY.readSchool, LIBRARY.write,
    WRITING.useOwn,
    VIDEO.joinSchool, VIDEO.host,
    ATTENDANCE.readSchool, ATTENDANCE.write,
    NOTIFICATION.readOwn, NOTIFICATION.writeOwn,
    BEHAVIOR.readSchool, BEHAVIOR.write,
    MTSS.readSchool, MTSS.write,
    RISK.readSchool,
  ],

  student: [
    COURSE.readOwn,
    USER.readOwn, USER.writeOwn,
    GRADE.readOwn,
    SUBMISSION.readOwn, SUBMISSION.createOwn,
    ASSIGNMENT.readOwn,
    CONTENT.readOwn,
    ANNOUNCEMENT.readOwn,
    MESSAGE.readOwn, MESSAGE.writeOwn,
    ANALYTICS.readOwn,
    DISCUSSION.readSchool, DISCUSSION.writeOwn, DISCUSSION.deleteOwn,
    INTEGRITY.readOwn,
    LIBRARY.readOwn,
    WRITING.useOwn,
    VIDEO.joinOwn,
    ATTENDANCE.readOwn,
    NOTIFICATION.readOwn, NOTIFICATION.writeOwn,
    BEHAVIOR.readOwn,
    MTSS.readOwn,
    RISK.readOwn,
  ],

  parent: [
    COURSE.readOwn,
    USER.readOwn,
    GRADE.readOwn,
    ASSIGNMENT.readOwn,
    ANNOUNCEMENT.readOwn,
    MESSAGE.readOwn, MESSAGE.writeOwn,
    ANALYTICS.readOwn,
    INTEGRITY.readOwn,
    ATTENDANCE.readOwn,
    NOTIFICATION.readOwn, NOTIFICATION.writeOwn,
    BEHAVIOR.readOwn,
    MTSS.readOwn,
    RISK.readOwn,
  ],

  counselor: [
    COURSE.readSchool,
    USER.readSchool,
    GRADE.readSchool,
    ANALYTICS.readSchool,
    ANNOUNCEMENT.readSchool,
    MESSAGE.readOwn, MESSAGE.writeOwn,
    INTEGRITY.readSchool,
    ATTENDANCE.readSchool,
    NOTIFICATION.readOwn, NOTIFICATION.writeOwn,
    BEHAVIOR.readSchool, BEHAVIOR.write,
    MTSS.readSchool, MTSS.write, MTSS.delete,
    RISK.readSchool,
    AUDIT.readSchool,
  ],

  guest: [
    ANNOUNCEMENT.readOwn,
  ],
};

// ─── helper: get all permissions for a set of roles ──────────────────────────

export function resolvePermissions(roles: RoleName[]): Permission[] {
  const seen = new Set<string>();
  const result: Permission[] = [];

  for (const role of roles) {
    for (const perm of ROLE_PERMISSIONS[role] ?? []) {
      const key = `${perm.resource}:${perm.action}:${perm.scope}`;
      if (!seen.has(key)) {
        seen.add(key);
        result.push(perm);
      }
    }
  }

  return result;
}
