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

// ─── role → permission map ────────────────────────────────────────────────────

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  super_admin: [
    // Super admins have everything — represented as a wildcard checked separately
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
  ],

  teacher: [
    COURSE.readOwn,                                          // own courses only
    USER.readOwn, USER.writeOwn,                             // own profile
    USER.readSchool,                                         // can look up students
    GRADE.readSchool, GRADE.write,
    SUBMISSION.readSchool, SUBMISSION.gradeSchool,
    ASSIGNMENT.readSchool, ASSIGNMENT.write, ASSIGNMENT.delete, ASSIGNMENT.publish,
    CONTENT.readSchool, CONTENT.write, CONTENT.delete, CONTENT.publish,
    ANNOUNCEMENT.readOwn, ANNOUNCEMENT.write,
    MESSAGE.readOwn, MESSAGE.writeOwn,
    ANALYTICS.readOwn,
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
  ],

  parent: [
    COURSE.readOwn,                                          // child's courses
    USER.readOwn,                                            // own profile
    GRADE.readOwn,                                           // child's grades
    ASSIGNMENT.readOwn,                                      // child's assignments
    ANNOUNCEMENT.readOwn,
    MESSAGE.readOwn, MESSAGE.writeOwn,                       // communicate with teachers
    ANALYTICS.readOwn,                                       // child's progress
  ],

  counselor: [
    COURSE.readSchool,
    USER.readSchool,
    GRADE.readSchool,
    ANALYTICS.readSchool,
    ANNOUNCEMENT.readSchool,
    MESSAGE.readOwn, MESSAGE.writeOwn,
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
