'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  GraduationCap, LayoutDashboard, BookOpen, Users, Brain,
  Video, Accessibility, Menu, X, LogOut, ChevronDown,
} from 'lucide-react';
import { LanguageSelector } from './LanguageSelector';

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

  return (
    <>
      <header className="lg:hidden fixed top-0 left-0 right-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <button onClick={() => setOpen(true)} className="text-gray-600 hover:text-gray-900" aria-label="Open navigation menu">
          <Menu className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <GraduationCap className="w-5 h-5 text-cps-blue" />
          <span className="font-bold text-cps-blue text-sm">ConnectED</span>
        </div>
        <LanguageSelector currentLocale={locale} />
      </header>

      {open && (
        <div className="fixed inset-0 bg-black/50 z-30 lg:hidden" onClick={() => setOpen(false)} role="presentation" />
      )}

      <aside
        id="main-nav"
        className={`fixed top-0 left-0 h-full z-40 w-64 bg-cps-blue text-white flex flex-col transform transition-transform duration-200 ${open ? 'translate-x-0' : '-translate-x-full'} lg:relative lg:translate-x-0 rtl:left-auto rtl:right-0 rtl:-translate-x-0 rtl:translate-x-full lg:rtl:translate-x-0 ${open ? 'rtl:!translate-x-0' : ''}`}
        role="navigation"
        aria-label="Main navigation"
      >
        <div className="flex items-center justify-between p-4 border-b border-white/20">
          <Link href="/student" className="flex items-center gap-2" aria-label="ConnectED home">
            <GraduationCap className="w-7 h-7 text-cps-gold" />
            <div>
              <div className="font-bold text-base leading-tight">ConnectED</div>
              <div className="text-[11px] text-blue-200">Chicago Public Schools</div>
            </div>
          </Link>
          <button className="lg:hidden text-white/80 hover:text-white" onClick={() => setOpen(false)} aria-label="Close navigation menu">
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
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active ? 'bg-white/20 text-white' : 'text-blue-100 hover:bg-white/10 hover:text-white'
                }`}
                aria-current={active ? 'page' : undefined}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/20 space-y-2">
          <div className="px-3">
            <LanguageSelector currentLocale={locale} />
          </div>
          <div className="flex items-center gap-3 px-3 py-2">
            <div className="w-8 h-8 rounded-full bg-cps-gold flex items-center justify-center text-cps-blue font-bold text-xs" aria-hidden="true">JW</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">Jordan Williams</div>
              <div className="text-[11px] text-blue-200 truncate">Student</div>
            </div>
            <ChevronDown className="w-4 h-4 text-blue-200 shrink-0" aria-hidden="true" />
          </div>
          <button className="flex items-center gap-2 w-full px-3 py-2 text-blue-100 hover:text-white hover:bg-white/10 rounded-lg text-sm transition-colors">
            <LogOut className="w-4 h-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
