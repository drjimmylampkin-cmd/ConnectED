'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  GraduationCap, LayoutDashboard, BookOpen, Users, Brain,
  Video, Accessibility, Menu, X, LogOut, ChevronDown,
  Sun, Moon, Palette, User, ShieldAlert, MessageSquare,
  Library, PenTool, Bell, ClipboardList, Calendar,
  Zap, FileText, GraduationCap as EnrollIcon,
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { useA11y } from '@/components/accessibility/A11yProvider';
import { useSession } from '@/components/auth/SessionProvider';
import { UserAvatar } from '@/components/profile/UserAvatar';

// All nav items with optional role guard (undefined = visible to all)
const ALL_NAV_ITEMS = [
  // Core
  { href: '/student',          label: 'Dashboard',       icon: LayoutDashboard, roles: ['student', 'school_admin', 'super_admin'] },
  { href: '/teacher',          label: 'Classroom',       icon: BookOpen,        roles: ['teacher', 'school_admin', 'super_admin'] },
  { href: '/courses',          label: 'Courses',         icon: BookOpen,        roles: undefined },
  { href: '/gradebook',        label: 'Gradebook',       icon: LayoutDashboard, roles: ['student', 'teacher', 'school_admin', 'super_admin', 'parent'] },
  { href: '/parent',           label: 'Parent View',     icon: Users,           roles: ['parent', 'school_admin', 'super_admin'] },
  { href: '/tutor',            label: 'AI Tutor',        icon: Brain,           roles: undefined },
  // New features
  { href: '/discussions',      label: 'Discussions',     icon: MessageSquare,   roles: undefined },
  { href: '/video',            label: 'Live Video',      icon: Video,           roles: undefined },
  { href: '/library',          label: 'Library',         icon: Library,         roles: undefined },
  { href: '/writing-center',   label: 'Writing Center',  icon: PenTool,         roles: undefined },
  { href: '/integrity',          label: 'Integrity',        icon: ShieldAlert,  roles: ['teacher', 'school_admin', 'super_admin'] },
  // Communication & tools
  { href: '/messages',           label: 'Messages',         icon: MessageSquare, roles: undefined },
  { href: '/notifications',      label: 'Notifications',    icon: Bell,          roles: undefined },
  { href: '/calendar',           label: 'Calendar',         icon: Calendar,      roles: undefined },
  { href: '/attendance',         label: 'Attendance',       icon: ClipboardList, roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
  { href: '/speedgrader',        label: 'SpeedGrader',      icon: Zap,           roles: ['teacher', 'school_admin', 'super_admin'] },
  { href: '/progress-reports',   label: 'Progress Reports', icon: FileText,      roles: ['teacher', 'school_admin', 'super_admin', 'counselor'] },
  // Admin & settings
  { href: '/admin/enrollment',   label: 'Enrollment',       icon: EnrollIcon,    roles: ['school_admin', 'super_admin'] },
  { href: '/admin',              label: 'Admin',            icon: Users,         roles: ['school_admin', 'super_admin'] },
  { href: '/accessibility-hub',  label: 'Accessibility',    icon: Accessibility, roles: undefined },
];

export function Sidebar({ locale }: { locale: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const router   = useRouter();
  const { settings, updateSettings } = useA11y();
  const { user, clear } = useSession();

  const isDark = settings.colorScheme === 'dark' || (settings.colorScheme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  const toggleDarkMode = () => {
    updateSettings({ colorScheme: isDark ? 'light' : 'dark' });
  };

  const isGlassLight = settings.theme === 'glass' && !isDark;

  return (
    <>
      <header
        className="lg:hidden fixed top-0 left-0 right-0 z-20 px-4 py-3 flex items-center justify-between themed-sidebar"
        style={{
          background: 'var(--t-surface)',
          borderBottom: '1px solid var(--t-border)',
          backdropFilter: settings.theme === 'glass' ? 'blur(24px)' : undefined,
        }}
      >
        <button onClick={() => setOpen(true)} style={{ color: 'var(--t-text-secondary)' }} aria-label="Open navigation menu">
          <Menu className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5" style={{ color: 'var(--accent)' }} />
          <span className="font-bold text-sm" style={{ color: 'var(--accent)' }}>ConnectED</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleDarkMode} className="p-1.5 rounded-lg" style={{ color: 'var(--t-text-secondary)' }} aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}>
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <LanguageSelector currentLocale={locale} />
        </div>
      </header>

      {open && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setOpen(false)} role="presentation" />
      )}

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
        <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--t-sidebar-border)' }}>
          <Link href="/student" className="flex items-center gap-2" aria-label="ConnectED home">
            <GraduationCap className="w-7 h-7 text-cps-gold" />
            <div>
              <div className="font-bold text-base leading-tight">ConnectED</div>
              <div className="text-[11px]" style={{ color: 'var(--t-sidebar-subtle)' }}>Chicago Public Schools</div>
            </div>
          </Link>
          <button className="lg:hidden" style={{ color: 'var(--t-sidebar-subtle)' }} onClick={() => setOpen(false)} aria-label="Close navigation menu">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto" aria-label="Main">
          {ALL_NAV_ITEMS
            .filter(({ roles }) =>
              !roles || !user || roles.some(r => user.roles.includes(r as never)),
            )
            .map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + '/');
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors"
                style={{
                  background: active ? 'var(--t-sidebar-active)' : undefined,
                  color: active ? 'var(--t-sidebar-text)' : 'var(--t-sidebar-subtle)',
                }}
                onMouseEnter={e => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = 'var(--t-sidebar-hover)';
                }}
                onMouseLeave={e => {
                  if (!active) (e.currentTarget as HTMLElement).style.background = '';
                }}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 space-y-2" style={{ borderTop: '1px solid var(--t-sidebar-border)' }}>
          <div className="flex items-center gap-1 px-1">
            <button
              onClick={toggleDarkMode}
              className="flex items-center gap-2 flex-1 px-3 py-2 rounded-lg text-sm transition-colors"
              style={{ color: 'var(--t-sidebar-subtle)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              {isDark ? 'Light' : 'Dark'}
            </button>
            <Link
              href="/accessibility-hub"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors"
              style={{ color: 'var(--t-sidebar-subtle)' }}
              onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
              onMouseLeave={e => (e.currentTarget.style.background = '')}
              aria-label="Theme settings"
            >
              <Palette className="w-4 h-4" />
              Theme
            </Link>
          </div>
          <div className="px-3">
            <LanguageSelector currentLocale={locale} />
          </div>
          <Link
            href="/profile"
            onClick={() => setOpen(false)}
            className="flex items-center gap-3 px-3 py-2 rounded-lg transition-colors"
            style={{ color: 'var(--t-sidebar-text)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = '')}
            aria-label="View profile"
          >
            {user ? (
              <UserAvatar
                firstName={user.firstName}
                lastName={user.lastName}
                size="md"
              />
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
            <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--t-sidebar-subtle)' }} aria-hidden="true" />
          </Link>
          <button
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors"
            style={{ color: 'var(--t-sidebar-subtle)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = '')}
            aria-label="Sign out"
            onClick={async () => {
              await fetch('/api/auth/logout', { method: 'POST' });
              clear();
              router.push('/login');
            }}
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
