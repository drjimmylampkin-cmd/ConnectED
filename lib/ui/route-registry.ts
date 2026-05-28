/**
 * App route registry — declarative list of every primary page route the
 * UI links to. Used by tests to assert the registry stays internally
 * consistent (unique paths, role requirements declared for role-specific
 * areas) and by future tooling to check that <SafeLink> targets resolve
 * to a real entry.
 */

export interface AppRouteContract {
  path: string;
  label: string;
  area:
    | 'auth'
    | 'student'
    | 'teacher'
    | 'parent'
    | 'admin'
    | 'shared'
    | 'ai'
    | 'integrity'
    | 'system';
  protected: boolean;
  requiredRoles?: string[];
}

export const APP_ROUTES: AppRouteContract[] = [
  { path: '/', label: 'Home', area: 'shared', protected: false },
  { path: '/login', label: 'Login', area: 'auth', protected: false },

  { path: '/student', label: 'Student Dashboard', area: 'student', protected: true, requiredRoles: ['student', 'school_admin', 'super_admin'] },
  { path: '/teacher', label: 'Teacher Dashboard', area: 'teacher', protected: true, requiredRoles: ['teacher', 'school_admin', 'super_admin'] },
  { path: '/parent',  label: 'Parent Dashboard',  area: 'parent',  protected: true, requiredRoles: ['parent', 'school_admin', 'super_admin'] },
  { path: '/admin',   label: 'Admin Console',     area: 'admin',   protected: true, requiredRoles: ['school_admin', 'super_admin'] },
  { path: '/counselor', label: 'Counselor Dashboard', area: 'admin', protected: true, requiredRoles: ['counselor', 'school_admin', 'super_admin'] },

  { path: '/courses', label: 'Courses', area: 'shared', protected: true },
  { path: '/calendar', label: 'Calendar', area: 'shared', protected: true },
  { path: '/messages', label: 'Messages', area: 'shared', protected: true },
  { path: '/notifications', label: 'Notifications', area: 'shared', protected: true },
  { path: '/discussions', label: 'Discussions', area: 'shared', protected: true },

  { path: '/gradebook',   label: 'Gradebook',   area: 'teacher', protected: true, requiredRoles: ['teacher', 'school_admin', 'super_admin'] },
  { path: '/speedgrader', label: 'SpeedGrader', area: 'teacher', protected: true, requiredRoles: ['teacher', 'school_admin', 'super_admin'] },

  { path: '/attendance', label: 'Attendance', area: 'shared', protected: true },
  { path: '/library',    label: 'Library',    area: 'shared', protected: true },
  { path: '/writing-center', label: 'Writing Center', area: 'shared', protected: true },

  { path: '/integrity', label: 'Integrity Center', area: 'integrity', protected: true, requiredRoles: ['teacher', 'counselor', 'school_admin', 'super_admin'] },

  { path: '/video', label: 'Video Sessions', area: 'shared', protected: true },
  { path: '/live',  label: 'Live Session',   area: 'shared', protected: true },

  { path: '/tutor', label: 'AI Tutor', area: 'ai', protected: true, requiredRoles: ['student', 'teacher', 'school_admin', 'super_admin'] },

  { path: '/profile', label: 'Profile', area: 'shared', protected: true },
  { path: '/accessibility-hub', label: 'Accessibility Hub', area: 'shared', protected: true },
  { path: '/progress-reports', label: 'Progress Reports', area: 'shared', protected: true },
  { path: '/dashboards', label: 'K-12 Dashboards', area: 'shared', protected: true },
];
