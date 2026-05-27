'use client';

import { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  GraduationCap, LayoutDashboard, BookOpen, Users, Brain,
  Video, Accessibility, Menu, X, LogOut,
  Sun, Moon, Palette, User, ShieldAlert, Mail,
  Library, PenTool, Bell, ClipboardList, Calendar,
  Zap, FileText, Search, ChevronRight, ChevronDown, Users2,
  BarChart3, AlertTriangle, Layers, Target, Scale, Heart, Building2,
} from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import { LanguageSelector } from './LanguageSelector';
import { useA11y } from '@/components/accessibility/A11yProvider';
import { useSession } from '@/components/auth/SessionProvider';
import { UserAvatar } from '@/components/profile/UserAvatar';
import { CommandPalette } from '@/components/ui/CommandPalette';
import { DevModeToggle } from '@/components/devmode/DevModeToggle';

type RoleName = 'super_admin' | 'school_admin' | 'teacher' | 'student' | 'parent' | 'counselor' | 'guest';

interface NavItem {
  href: string;
  label: string;
  parentLabel?: string;
  icon: React.ElementType;
  roles?: RoleName[];
  exact?: boolean;
  badge?: number;
}

interface NavGroup {
  groupKey: 'core' | 'communication' | 'tools' | 'analytics' | 'admin';
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    groupKey: 'core',
    items: [
      { href: '/student',  label: 'Dashboard',   icon: LayoutDashboard, roles: ['student', 'school_admin', 'super_admin'],                    exact: true },
      { href: '/teacher',  label: 'Classroom',   icon: BookOpen,        roles: ['teacher', 'school_admin', 'super_admin'],                    exact: true },
      { href: '/courses',  label: 'Courses',     icon: BookOpen },
      { href: '/gradebook',label: 'Gradebook',   icon: LayoutDashboard, roles: ['student', 'teacher', 'school_admin', 'super_admin', 'parent'] },
      { href: '/parent',   label: 'Parent View', parentLabel: 'My Children', icon: Users, roles: ['parent', 'school_admin', 'super_admin'],     exact: true },
      { href: '/counselor',label: 'Counselor',   icon: Users,           roles: ['counselor', 'school_admin', 'super_admin'],                   exact: true },
    ],
  },
  {
    groupKey: 'communication',
    items: [
      { href: '/messages',      label: 'Messages',      icon: Mail,           badge: 3 },
      { href: '/discussions',   label: 'Discussions',   icon: Users2 },
      { href: '/notifications', label: 'Notifications', icon: Bell,           badge: 7 },
    ],
  },
  {
    groupKey: 'tools',
    items: [
      { href: '/tutor',          label: 'AI Tutor',      icon: Brain },
      { href: '/calendar',       label: 'Calendar',      icon: Calendar },
      { href: '/library',        label: 'Library',       icon: Library },
      { href: '/writing-center', label: 'Writing Center',icon: PenTool },
      { href: '/video',          label: 'Live Video',    icon: Video },
      { href: '/integrity',      label: 'Integrity',     icon: ShieldAlert,   roles: ['teacher', 'school_admin', 'super_admin'] },
      { href: '/attendance',     label: 'Attendance',    icon: ClipboardList, roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/speedgrader',    label: 'SpeedGrader',   icon: Zap,           roles: ['teacher', 'school_admin', 'super_admin'] },
      { href: '/progress-reports',label:'Progress Reports',icon: FileText,    roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
    ],
  },
  {
    groupKey: 'analytics',
    items: [
      { href: '/dashboards/student-profile',    label: 'Student Profile',     icon: User,           roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/teacher-classroom',   label: 'Classroom Analytics', icon: BookOpen,       roles: ['teacher', 'school_admin', 'super_admin'] },
      { href: '/dashboards/early-warning',       label: 'Early Warning',       icon: AlertTriangle,  roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/mtss',                label: 'MTSS / RTI',          icon: Layers,         roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/standards-mastery',    label: 'Standards Mastery',   icon: Target,         roles: ['teacher', 'school_admin', 'super_admin'] },
      { href: '/dashboards/assessment',           label: 'Assessment',          icon: BarChart3,      roles: ['teacher', 'school_admin', 'super_admin'] },
      { href: '/dashboards/attendance',           label: 'Attendance Analytics',icon: Calendar,       roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/behavior',             label: 'Behavior',            icon: ShieldAlert,    roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/graduation',           label: 'Graduation Readiness',icon: GraduationCap,  roles: ['school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/equity',               label: 'Equity',              icon: Scale,          roles: ['school_admin', 'super_admin'] },
      { href: '/dashboards/school-leader',        label: 'School Leader',       icon: Building2,      roles: ['school_admin', 'super_admin'] },
      { href: '/dashboards/district',             label: 'District',            icon: Building2,      roles: ['super_admin'] },
      { href: '/dashboards/postsecondary',        label: 'Postsecondary',       icon: GraduationCap,  roles: ['school_admin', 'super_admin', 'counselor'] },
      { href: '/dashboards/parent-enhanced',      label: 'Parent Dashboard',    icon: Heart,          roles: ['parent', 'school_admin', 'super_admin'] },
      { href: '/dashboards/student-self',         label: 'My Progress',         icon: Target,         roles: ['student', 'school_admin', 'super_admin'] },
    ],
  },
  {
    groupKey: 'admin',
    items: [
      { href: '/admin/enrollment', label: 'Enrollment', icon: GraduationCap, roles: ['school_admin', 'super_admin'] },
      { href: '/admin',            label: 'Admin',      icon: Users,          roles: ['school_admin', 'super_admin'], exact: true },
      { href: '/accessibility-hub',label: 'Accessibility', icon: Accessibility },
    ],
  },
];

const GROUP_LABELS: Record<NavGroup['groupKey'], string> = {
  core: 'Core',
  communication: 'Communication',
  tools: 'Tools',
  analytics: 'Analytics',
  admin: 'Admin',
};

function getHomeUrl(roles: string[]): string {
  if (roles.includes('super_admin') || roles.includes('school_admin')) return '/admin';
  if (roles.includes('teacher')) return '/teacher';
  if (roles.includes('parent')) return '/parent';
  if (roles.includes('counselor')) return '/counselor';
  return '/student';
}

function getNavLabel(item: NavItem, userRoles: string[]): string {
  if (item.href === '/parent' && item.parentLabel && userRoles.includes('parent') && !userRoles.some(r => ['school_admin', 'super_admin'].includes(r))) {
    return item.parentLabel;
  }
  return item.label;
}

function formatBadge(count: number): string {
  return count > 99 ? '99+' : String(count);
}

export function Sidebar({ locale }: { locale: string }) {
  const [open, setOpen]               = useState(false);
  const [palettOpen, setPaletteOpen]  = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set(['core']));
  const pathname  = usePathname();
  const router    = useRouter();
  const { settings, updateSettings } = useA11y();
  const { user, clear } = useSession();

  const userRoles: string[] = user?.roles ?? [];

  const toggleGroup = useCallback((groupKey: string) => {
    setExpandedGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupKey)) next.delete(groupKey);
      else next.add(groupKey);
      return next;
    });
  }, []);

  // Auto-expand groups containing the active route
  useEffect(() => {
    for (const group of NAV_GROUPS) {
      if (group.items.some(item => item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + '/'))) {
        setExpandedGroups(prev => {
          if (prev.has(group.groupKey)) return prev;
          const next = new Set(prev);
          next.add(group.groupKey);
          return next;
        });
      }
    }
  }, [pathname]);

  const isDark = settings.colorScheme === 'dark' ||
    (settings.colorScheme === 'system' && typeof window !== 'undefined' &&
     window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleDarkMode = useCallback(() => {
    updateSettings({ colorScheme: isDark ? 'light' : 'dark' });
  }, [isDark, updateSettings]);

  const homeUrl = getHomeUrl(userRoles);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setPaletteOpen(v => !v);
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function isActive(item: NavItem): boolean {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(item.href + '/');
  }

  function filterItems(items: NavItem[]): NavItem[] {
    return items.filter(({ roles }) =>
      !roles || !user || roles.some(r => userRoles.includes(r))
    );
  }

  async function handleSignOut() {
    await fetch('/api/auth/logout', { method: 'POST' });
    clear();
    router.push('/login');
  }

  const sidebarContent = (
    <>
      {/* Header: logo + search */}
      <div
        className="flex items-center justify-between p-4"
        style={{ borderBottom: '1px solid var(--t-sidebar-border)' }}
      >
        <Link href={homeUrl} className="flex items-center gap-2" aria-label="ConnectED home" onClick={() => setOpen(false)}>
          <GraduationCap className="w-7 h-7 text-cps-gold" />
          <div>
            <div className="font-bold text-base leading-tight">ConnectED</div>
            <div className="text-[11px]" style={{ color: 'var(--t-sidebar-subtle)' }}>Chicago Public Schools</div>
          </div>
        </Link>
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setPaletteOpen(true); setOpen(false); }}
            className="touch-target rounded-lg transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
            aria-label="Search (Cmd K)"
            style={{ color: 'var(--t-sidebar-subtle)' }}
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            className="lg:hidden touch-target rounded-lg transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
            style={{ color: 'var(--t-sidebar-subtle)' }}
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Nav groups */}
      <nav className="flex-1 p-3 overflow-y-auto" aria-label="Main">
        {NAV_GROUPS.map((group, gi) => {
          const visibleItems = filterItems(group.items);
          if (visibleItems.length === 0) return null;
          const isExpanded = expandedGroups.has(group.groupKey);
          return (
            <div key={group.groupKey} className={gi > 0 ? 'mt-2' : ''}>
              <button
                onClick={() => toggleGroup(group.groupKey)}
                className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[10px] font-semibold uppercase tracking-widest transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                style={{ color: 'var(--t-sidebar-subtle)', opacity: 0.6 }}
                aria-expanded={isExpanded}
                aria-controls={`nav-group-${group.groupKey}`}
              >
                <span>{GROUP_LABELS[group.groupKey]}</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform duration-[var(--motion-duration-normal)] ${isExpanded ? 'rotate-0' : '-rotate-90'}`}
                  aria-hidden="true"
                />
              </button>
              <div
                id={`nav-group-${group.groupKey}`}
                className={`space-y-0.5 overflow-hidden transition-all duration-[var(--motion-duration-normal)] ease-[var(--motion-easing-standard)] ${isExpanded ? 'max-h-[500px] opacity-100 mt-1' : 'max-h-0 opacity-0'}`}
                role="group"
                aria-label={GROUP_LABELS[group.groupKey]}
              >
                {visibleItems.map(item => {
                  const active = isActive(item);
                  const Icon = item.icon;
                  const label = getNavLabel(item, userRoles);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
                      style={{
                        background: active ? 'var(--t-sidebar-active)' : undefined,
                        color: active ? 'var(--t-sidebar-text)' : 'var(--t-sidebar-subtle)',
                      }}
                      aria-current={active ? 'page' : undefined}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span className="truncate flex-1">{label}</span>
                      {item.badge != null && item.badge > 0 && (
                        <span className="nav-badge" aria-label={`${item.badge} unread`}>
                          {formatBadge(item.badge)}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 space-y-1" style={{ borderTop: '1px solid var(--t-sidebar-border)' }}>
        {/* Theme controls row */}
        <div className="flex items-center gap-1">
          <button
            onClick={toggleDarkMode}
            className="flex items-center gap-2 flex-1 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            style={{ color: 'var(--t-sidebar-subtle)' }}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            {isDark ? 'Light' : 'Dark'}
          </button>
          <Link
            href="/accessibility-hub"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
            style={{ color: 'var(--t-sidebar-subtle)' }}
            aria-label="Theme settings"
          >
            <Palette className="w-4 h-4" />
            Theme
          </Link>
        </div>

        {/* Language selector */}
        <div className="px-3">
          <LanguageSelector currentLocale={locale} />
        </div>

        {/* Profile link */}
        <Link
          href="/profile"
          onClick={() => setOpen(false)}
          className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
          style={{ color: 'var(--t-sidebar-text)' }}
          aria-label="View profile"
        >
          {user ? (
            <UserAvatar firstName={user.firstName} lastName={user.lastName} size="md" />
          ) : (
            <div className="w-8 h-8 rounded-full flex items-center justify-center" style={{ background: 'var(--t-sidebar-hover)' }}>
              <User className="w-4 h-4" style={{ color: 'var(--t-sidebar-subtle)' }} aria-hidden="true" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">
              {user ? `${user.firstName} ${user.lastName}` : 'Loading…'}
            </div>
            <div className="text-[11px] truncate capitalize" style={{ color: 'var(--t-sidebar-subtle)' }}>
              {user?.roles?.[0]?.replace(/_/g, ' ') ?? ''}
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--t-sidebar-subtle)' }} aria-hidden="true" />
        </Link>

        {/* Dev Mode toggle */}
        <DevModeToggle />

        {/* Sign out with confirmation dialog */}
        <Dialog.Root open={signOutOpen} onOpenChange={setSignOutOpen}>
          <Dialog.Trigger asChild>
            <button
              className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              style={{ color: 'var(--t-sidebar-subtle)' }}
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
              Sign out
            </button>
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Overlay className="fixed inset-0 bg-black/50 z-50" />
            <Dialog.Content
              className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm rounded-2xl p-6 shadow-xl"
              style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
            >
              <Dialog.Title className="text-base font-semibold mb-2" style={{ color: 'var(--t-text)' }}>
                Sign out of ConnectED?
              </Dialog.Title>
              <Dialog.Description className="text-sm mb-5" style={{ color: 'var(--t-text-secondary)' }}>
                You&apos;ll need to sign back in to continue.
              </Dialog.Description>
              <div className="flex gap-3 justify-end">
                <Dialog.Close asChild>
                  <button
                    className="px-4 py-2 rounded-lg text-sm font-medium transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                    style={{ color: 'var(--t-text-secondary)', border: '1px solid var(--t-border)' }}
                  >
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  onClick={handleSignOut}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                  style={{ background: 'var(--sem-danger-text)', '--tw-ring-color': 'var(--sem-danger-text)' } as React.CSSProperties}
                >
                  Sign out
                </button>
              </div>
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </>
  );

  return (
    <>
      {/* Mobile header — hamburger + logo only (no duplicate controls) */}
      <header
        className="lg:hidden fixed top-0 left-0 right-0 z-20 px-4 py-3 flex items-center justify-between themed-sidebar"
        style={{
          background: 'var(--t-surface)',
          borderBottom: '1px solid var(--t-border)',
          backdropFilter: settings.theme === 'glass' ? 'blur(24px)' : undefined,
        }}
      >
        <button
          onClick={() => setOpen(true)}
          className="touch-target rounded-lg hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ color: 'var(--t-text-secondary)' }}
          aria-label="Open navigation menu"
        >
          <Menu className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <span className="font-bold text-sm" style={{ color: 'var(--accent)' }}>ConnectED</span>
        </div>
        <button
          onClick={() => setPaletteOpen(true)}
          className="touch-target rounded-lg hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          style={{ color: 'var(--t-text-secondary)' }}
          aria-label="Search (Cmd K)"
        >
          <Search className="w-5 h-5" />
        </button>
      </header>

      {/* Mobile overlay backdrop */}
      {open && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={() => setOpen(false)}
          role="presentation"
        />
      )}

      {/* Sidebar */}
      <aside
        id="main-nav"
        className={`fixed top-0 h-full z-40 w-64 flex flex-col transform transition-transform duration-200 themed-sidebar
          ltr:left-0 rtl:right-0
          ${open ? 'translate-x-0' : 'ltr:-translate-x-full rtl:translate-x-full'}
          lg:relative lg:translate-x-0`}
        role="navigation"
        aria-label="Main navigation"
        style={{
          background: 'var(--t-sidebar-bg)',
          color: 'var(--t-sidebar-text)',
          opacity: 'var(--sidebar-opacity)',
          borderRight: settings.theme !== 'classic' || isDark ? '1px solid var(--t-sidebar-border)' : undefined,
          backdropFilter: settings.theme === 'glass' ? 'blur(24px) saturate(180%)' : settings.theme === 'neon' ? 'blur(20px)' : undefined,
        }}
      >
        {sidebarContent}
      </aside>

      {/* Command palette */}
      <CommandPalette open={palettOpen} onClose={() => setPaletteOpen(false)} />
    </>
  );
}
