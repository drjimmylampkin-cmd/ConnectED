'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import {
  Search, LayoutDashboard, BookOpen, Users, Brain, Video,
  Accessibility, Mail, Bell, Calendar,
  Library, PenTool, ClipboardList, Zap, FileText, ShieldAlert,
  GraduationCap, X, Clock, Plus, Settings, ArrowRight,
} from 'lucide-react';

type EntryKind = 'page' | 'action';

interface NavEntry {
  label: string;
  href: string;
  icon: React.ElementType;
  keywords?: string;
  kind?: EntryKind;
}

const PAGE_ENTRIES: NavEntry[] = [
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

const ACTION_ENTRIES: NavEntry[] = [
  { label: 'New Message',          href: '/messages?compose=true',       icon: Plus,     keywords: 'compose write send', kind: 'action' },
  { label: 'Schedule Office Hours',href: '/calendar?new=office-hours',   icon: Calendar, keywords: 'availability meeting', kind: 'action' },
  { label: 'Theme Settings',       href: '/accessibility-hub',           icon: Settings, keywords: 'dark mode contrast theme', kind: 'action' },
];

const ALL_ENTRIES: NavEntry[] = [
  ...PAGE_ENTRIES.map(e => ({ ...e, kind: 'page' as EntryKind })),
  ...ACTION_ENTRIES,
];

const RECENT_KEY = 'connected-cmd-recent';
const MAX_RECENT = 5;

function getRecentHrefs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(RECENT_KEY);
    return stored ? (JSON.parse(stored) as string[]).slice(0, MAX_RECENT) : [];
  } catch { return []; }
}

function addRecentHref(href: string) {
  try {
    const current = getRecentHrefs().filter(h => h !== href);
    current.unshift(href);
    localStorage.setItem(RECENT_KEY, JSON.stringify(current.slice(0, MAX_RECENT)));
  } catch { /* localStorage unavailable */ }
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function CommandPalette({ open, onClose }: Props) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentHrefs, setRecentHrefs] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  const hasQuery = query.trim().length > 0;

  const filtered = hasQuery
    ? ALL_ENTRIES.filter(e =>
        e.label.toLowerCase().includes(query.toLowerCase()) ||
        e.keywords?.toLowerCase().includes(query.toLowerCase())
      )
    : ALL_ENTRIES;

  const recentEntries = hasQuery
    ? []
    : recentHrefs
        .map(href => ALL_ENTRIES.find(e => e.href === href))
        .filter((e): e is NavEntry => e !== undefined);

  const allResults = hasQuery ? filtered : [...recentEntries, ...filtered.filter(e => !recentHrefs.includes(e.href))];

  const navigate = useCallback((href: string) => {
    addRecentHref(href);
    router.push(href);
    onClose();
    setQuery('');
    setActiveIndex(0);
  }, [router, onClose]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setRecentHrefs(getRecentHrefs());
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  // Reset active index when results change
  useEffect(() => { setActiveIndex(0); }, [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex(prev => (prev + 1) % allResults.length);
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex(prev => (prev - 1 + allResults.length) % allResults.length);
      }
      if (e.key === 'Enter' && allResults.length > 0) {
        e.preventDefault();
        navigate(allResults[activeIndex]?.href ?? allResults[0].href);
      }
    }
    if (open) document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose, allResults, activeIndex, navigate]);

  // Scroll active item into view
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.children[activeIndex] as HTMLElement | undefined;
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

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
        className="w-full max-w-lg rounded-2xl overflow-hidden shadow-2xl bg-[var(--t-surface)] border border-[var(--t-border)]"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--t-border)]">
          <Search className="w-4 h-4 shrink-0 text-[var(--t-text-muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search pages, actions, or type a command…"
            className="flex-1 bg-transparent text-sm outline-none text-[var(--t-text)]"
            aria-label="Search query"
            aria-activedescendant={allResults.length > 0 ? `cmd-item-${activeIndex}` : undefined}
            role="combobox"
            aria-expanded="true"
            aria-controls="cmd-results"
            aria-autocomplete="list"
          />
          <button
            onClick={onClose}
            className="touch-target rounded-lg transition-colors hover:bg-[var(--t-hover-bg)]"
            aria-label="Close search"
          >
            <X className="w-4 h-4 text-[var(--t-text-muted)]" aria-hidden="true" />
          </button>
        </div>

        {/* Results */}
        <ul
          ref={listRef}
          id="cmd-results"
          className="max-h-80 overflow-y-auto py-2"
          role="listbox"
          aria-label="Search results"
        >
          {/* Recent section header */}
          {!hasQuery && recentEntries.length > 0 && (
            <li className="px-4 py-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--t-text-muted)]" role="presentation">
              <Clock className="w-3 h-3 inline mr-1" aria-hidden="true" />
              Recent
            </li>
          )}
          {allResults.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-[var(--t-text-muted)]">
              No results found
            </li>
          ) : (
            <>
              {!hasQuery && recentEntries.length > 0 && (
                <>
                  {recentEntries.map((entry, i) => (
                    <PaletteItem
                      key={`recent-${entry.href}`}
                      entry={entry}
                      index={i}
                      isActive={activeIndex === i}
                      onSelect={navigate}
                      onHover={setActiveIndex}
                    />
                  ))}
                  <li className="px-4 py-1 mt-1 text-[10px] font-semibold uppercase tracking-widest text-[var(--t-text-muted)]" role="presentation">
                    All Pages
                  </li>
                </>
              )}
              {(hasQuery ? filtered : filtered.filter(e => !recentHrefs.includes(e.href))).map((entry, i) => {
                const globalIndex = hasQuery ? i : recentEntries.length + i;
                return (
                  <PaletteItem
                    key={entry.href}
                    entry={entry}
                    index={globalIndex}
                    isActive={activeIndex === globalIndex}
                    onSelect={navigate}
                    onHover={setActiveIndex}
                  />
                );
              })}
            </>
          )}
        </ul>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-[var(--t-border)] flex items-center gap-3 text-xs text-[var(--t-text-muted)]">
          <span><kbd className="px-1 py-0.5 rounded text-[10px] font-mono bg-[var(--t-kbd-bg)] border border-[var(--t-kbd-border)]">↑↓</kbd> navigate</span>
          <span><kbd className="px-1 py-0.5 rounded text-[10px] font-mono bg-[var(--t-kbd-bg)] border border-[var(--t-kbd-border)]">↵</kbd> open</span>
          <span><kbd className="px-1 py-0.5 rounded text-[10px] font-mono bg-[var(--t-kbd-bg)] border border-[var(--t-kbd-border)]">Esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}

function PaletteItem({ entry, index, isActive, onSelect, onHover }: {
  entry: NavEntry;
  index: number;
  isActive: boolean;
  onSelect: (href: string) => void;
  onHover: (index: number) => void;
}) {
  const Icon = entry.icon;
  const isAction = entry.kind === 'action';
  return (
    <li id={`cmd-item-${index}`} role="option" aria-selected={isActive}>
      <button
        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors text-[var(--t-text)] focus-visible:outline-none ${isActive ? 'bg-[var(--t-hover-bg)]' : 'hover:bg-[var(--t-hover-bg)]'}`}
        onClick={() => onSelect(entry.href)}
        onMouseEnter={() => onHover(index)}
      >
        <div
          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isAction ? 'bg-[var(--sem-success-bg)]' : 'bg-[var(--accent-light)]'}`}
          aria-hidden="true"
        >
          <Icon className={`w-3.5 h-3.5 ${isAction ? 'text-[var(--sem-success-text)]' : 'text-[var(--accent)]'}`} />
        </div>
        <span className="font-medium flex-1">{entry.label}</span>
        {isAction && <ArrowRight className="w-3 h-3 text-[var(--t-text-muted)]" aria-hidden="true" />}
        {!isAction && <span className="text-xs text-[var(--t-text-muted)]">{entry.href}</span>}
      </button>
    </li>
  );
}
