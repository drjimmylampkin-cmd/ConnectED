'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search, LayoutDashboard, BookOpen, Users, Brain, Video,
  Accessibility, MessageSquare, Mail, Bell, Calendar,
  Library, PenTool, ClipboardList, Zap, FileText, ShieldAlert,
  GraduationCap, X,
} from 'lucide-react';

interface NavEntry {
  label: string;
  href: string;
  icon: React.ElementType;
  keywords?: string;
}

const ALL_ENTRIES: NavEntry[] = [
  { label: 'Student Dashboard', href: '/student',         icon: LayoutDashboard, keywords: 'home overview' },
  { label: 'Classroom',         href: '/teacher',         icon: BookOpen,        keywords: 'teacher class' },
  { label: 'Courses',           href: '/courses',         icon: BookOpen,        keywords: 'classes subjects' },
  { label: 'Gradebook',         href: '/gradebook',       icon: LayoutDashboard, keywords: 'grades gpa' },
  { label: 'Parent View',       href: '/parent',          icon: Users,           keywords: 'family children' },
  { label: 'Counselor',         href: '/counselor',       icon: Users,           keywords: 'at risk caseload' },
  { label: 'AI Tutor',          href: '/tutor',           icon: Brain,           keywords: 'help study ai' },
  { label: 'Discussions',       href: '/discussions',     icon: Users,           keywords: 'forum group chat' },
  { label: 'Live Video',        href: '/video',           icon: Video,           keywords: 'live stream meeting' },
  { label: 'Library',           href: '/library',         icon: Library,         keywords: 'resources books files' },
  { label: 'Writing Center',    href: '/writing-center',  icon: PenTool,         keywords: 'essay writing help' },
  { label: 'Integrity',         href: '/integrity',       icon: ShieldAlert,     keywords: 'plagiarism turnitin' },
  { label: 'Messages',          href: '/messages',        icon: Mail,            keywords: 'inbox email direct' },
  { label: 'Notifications',     href: '/notifications',   icon: Bell,            keywords: 'alerts updates' },
  { label: 'Calendar',          href: '/calendar',        icon: Calendar,        keywords: 'schedule events dates' },
  { label: 'Attendance',        href: '/attendance',      icon: ClipboardList,   keywords: 'present absent' },
  { label: 'SpeedGrader',       href: '/speedgrader',     icon: Zap,             keywords: 'grading fast review' },
  { label: 'Progress Reports',  href: '/progress-reports',icon: FileText,        keywords: 'report card student' },
  { label: 'Enrollment',        href: '/admin/enrollment',icon: GraduationCap,   keywords: 'register students admin' },
  { label: 'Admin Console',     href: '/admin',           icon: Users,           keywords: 'administration manage' },
  { label: 'Accessibility Hub', href: '/accessibility-hub',icon: Accessibility,  keywords: 'theme contrast font color' },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: Props) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const filtered = query.trim()
    ? ALL_ENTRIES.filter(e =>
        e.label.toLowerCase().includes(query.toLowerCase()) ||
        e.keywords?.toLowerCase().includes(query.toLowerCase())
      )
    : ALL_ENTRIES;

  const navigate = useCallback((href: string) => {
    router.push(href);
    onClose();
    setQuery('');
  }, [router, onClose]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="command-palette-overlay"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search ConnectED"
    >
      <div
        className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl"
        style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div
          className="flex items-center gap-3 px-4 py-3 border-b"
          style={{ borderColor: 'var(--t-border)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pages, courses, assignments…"
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--t-text)' }}
            aria-label="Search query"
          />
          <button
            onClick={onClose}
            className="touch-target rounded-lg transition-colors hover:bg-[var(--t-hover-bg)]"
            aria-label="Close search"
          >
            <X className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <ul
          className="max-h-80 overflow-y-auto py-2"
          role="listbox"
          aria-label="Search results"
        >
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>
              No results found
            </li>
          ) : (
            filtered.map(entry => {
              const Icon = entry.icon;
              return (
                <li key={entry.href} role="option" aria-selected="false">
                  <button
                    className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:bg-[var(--t-hover-bg)]"
                    style={{ color: 'var(--t-text)' }}
                    onClick={() => navigate(entry.href)}
                  >
                    <div
                      className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                      style={{ background: 'var(--accent-light)' }}
                      aria-hidden="true"
                    >
                      <Icon className="w-3.5 h-3.5" style={{ color: 'var(--accent)' }} />
                    </div>
                    <span className="font-medium">{entry.label}</span>
                    <span className="ml-auto text-xs" style={{ color: 'var(--t-text-muted)' }}>
                      {entry.href}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        {/* Footer hint */}
        <div
          className="px-4 py-2 border-t flex items-center gap-3 text-xs"
          style={{ borderColor: 'var(--t-border)', color: 'var(--t-text-muted)' }}
        >
          <span><kbd className="px-1 py-0.5 rounded text-[10px] font-mono" style={{ background: 'var(--t-kbd-bg)', border: '1px solid var(--t-kbd-border)' }}>↵</kbd> to navigate</span>
          <span><kbd className="px-1 py-0.5 rounded text-[10px] font-mono" style={{ background: 'var(--t-kbd-bg)', border: '1px solid var(--t-kbd-border)' }}>Esc</kbd> to close</span>
        </div>
      </div>
    </div>
  );
}
