'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap, LayoutDashboard, BookOpen, Users, Brain,
  Video, Accessibility, Menu, X, LogOut, ChevronDown,
  Sun, Moon, Palette,
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';
import { useA11y } from '@/components/accessibility/A11yProvider';

const navItems = [
  { href: '/student', label: 'Student', icon: LayoutDashboard },
  { href: '/teacher', label: 'Teacher', icon: BookOpen },
  { href: '/parent', label: 'Parent', icon: Users },
  { href: '/tutor', label: 'Tutor', icon: Brain },
  { href: '/live', label: 'Live', icon: Video },
  { href: '/accessibility-hub', label: 'Accessibility', icon: Accessibility },
];

export function Sidebar({ locale }: { locale: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { settings, updateSettings } = useA11y();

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
        className={`fixed top-0 left-0 h-full z-40 w-64 flex flex-col transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 rtl:left-auto rtl:right-0 rtl:-translate-x-0 rtl:translate-x-full lg:rtl:translate-x-0 ${open ? 'rtl:!translate-x-0' : ''} themed-sidebar`}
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
          {navItems.map(({ href, label, icon: Icon }) => {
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
                {label}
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
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-cps-gold flex items-center justify-center font-bold text-xs" style={{ color: isGlassLight ? '#1c1c1e' : 'var(--accent)' }} aria-hidden="true">JW</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">Jordan Williams</div>
              <div className="text-[11px] truncate" style={{ color: 'var(--t-sidebar-subtle)' }}>Student</div>
            </div>
            <ChevronDown className="w-4 h-4 shrink-0" style={{ color: 'var(--t-sidebar-subtle)' }} aria-hidden="true" />
          </div>
          <button
            className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors"
            style={{ color: 'var(--t-sidebar-subtle)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-sidebar-hover)')}
            onMouseLeave={e => (e.currentTarget.style.background = '')}
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
