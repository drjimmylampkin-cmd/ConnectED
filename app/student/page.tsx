'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  BookOpen, ClipboardList, AlertTriangle, TrendingUp, TrendingDown,
  Calendar, Bell, ArrowRight, CheckCircle2, Clock,
  Plus, Circle, CheckCircle, Trash2, Flag, ExternalLink,
  BookMarked, PackageOpen,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData, courseGrades } from '@/lib/data/generators';

/* ── Skeleton primitives ─────────────────────────────────── */
function SkeletonLine({ w = '100%', h = '12px' }: { w?: string; h?: string }) {
  return (
    <div
      className="rounded animate-pulse"
      style={{ width: w, height: h, background: 'var(--t-border)' }}
    />
  );
}

function StatCardSkeleton() {
  return (
    <Card className="flex items-center gap-3 p-4">
      <div className="w-10 h-10 rounded-lg shrink-0 animate-pulse" style={{ background: 'var(--t-border)' }} />
      <div className="space-y-2 flex-1">
        <SkeletonLine w="40%" h="20px" />
        <SkeletonLine w="60%" h="10px" />
      </div>
    </Card>
  );
}

function AssignmentSkeleton() {
  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <div className="flex-1 space-y-1.5">
        <SkeletonLine w="55%" />
        <SkeletonLine w="35%" h="10px" />
      </div>
      <SkeletonLine w="56px" h="22px" />
    </div>
  );
}

function CourseSkeleton() {
  return (
    <div
      className="flex items-center gap-3 p-3 rounded-lg"
      style={{ border: '1px solid var(--t-border)' }}
    >
      <div className="w-10 h-10 rounded-lg shrink-0 animate-pulse" style={{ background: 'var(--t-border)' }} />
      <div className="flex-1 space-y-2">
        <SkeletonLine w="60%" />
        <SkeletonLine w="40%" h="10px" />
        <SkeletonLine w="80%" h="6px" />
      </div>
    </div>
  );
}

/* ── StatCard ────────────────────────────────────────────── */
function StatCard({ icon: Icon, label, value, bg, fg }: {
  icon: React.ElementType; label: string; value: string | number; bg: string; fg: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <div
        className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
        style={{ background: bg }}
        aria-hidden="true"
      >
        <Icon className="w-5 h-5" style={{ color: fg }} />
      </div>
      <div>
        <div className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>{value}</div>
        <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
      </div>
    </Card>
  );
}

/* ── Priority helpers ────────────────────────────────────── */
const PRIORITY_CYCLE = ['low', 'medium', 'high'] as const;
type Priority = typeof PRIORITY_CYCLE[number];

const PRIORITY_COLORS: Record<Priority, string> = {
  low: 'var(--sem-success-text)',
  medium: 'var(--sem-warning-text)',
  high: 'var(--sem-danger-text)',
};

const PRIORITY_LABELS: Record<Priority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
};

function nextPriority(p: Priority): Priority {
  return PRIORITY_CYCLE[(PRIORITY_CYCLE.indexOf(p) + 1) % 3];
}

/* ── Status badge helpers (text + color, not color-only) ─── */
const STATUS_PREFIX: Record<string, string> = {
  missing:   '⚠ Missing',
  pending:   '⏱ Pending',
  submitted: '↑ Submitted',
  graded:    '✓ Graded',
};

const STATUS_VARIANT: Record<string, 'danger' | 'warning' | 'success' | 'default'> = {
  missing:   'danger',
  pending:   'warning',
  submitted: 'info',
  graded:    'success',
};

/* ── Announcement read-state store (in-memory for now) ───── */
function useReadAnnouncements() {
  const [read, setRead] = useState<Set<string>>(new Set());
  const markRead = (id: string) => setRead(prev => new Set(prev).add(id));
  return { read, markRead };
}

/* ── Main page ───────────────────────────────────────────── */
export default function StudentDashboard() {
  const t = useTranslations('dashboard');
  const [todos, setTodos] = useState(mockData.todos);
  const [newTodo, setNewTodo]       = useState('');
  const [newPriority, setNewPriority] = useState<Priority>('medium');
  const [loading] = useState(false);
  const { read: readAnnouncements, markRead } = useReadAnnouncements();

  const { courses, assignments, announcements, currentStudent } = mockData;
  const pending = assignments.filter(a => a.status === 'pending');
  const missing = assignments.filter(a => a.status === 'missing');
  const avgGrade = Math.round(
    Object.values(courseGrades).reduce((s, v) => s + v, 0) / Object.values(courseGrades).length
  );
  const letterGrade =
    avgGrade >= 97 ? 'A+' : avgGrade >= 93 ? 'A'  : avgGrade >= 90 ? 'A-' :
    avgGrade >= 87 ? 'B+' : avgGrade >= 83 ? 'B'  : avgGrade >= 80 ? 'B-' :
    avgGrade >= 77 ? 'C+' : avgGrade >= 73 ? 'C'  : avgGrade >= 70 ? 'C-' :
    avgGrade >= 60 ? 'D'  : 'F';

  // Mock GPA trend data (would come from API)
  const gpaTrend = +2.1;
  const gpaTrendUp = gpaTrend >= 0;

  const upcoming = assignments
    .filter(a => a.status === 'pending' || a.status === 'missing')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const today = new Date();

  const completedCount = todos.filter(t => t.completed).length;

  function addTodo() {
    if (!newTodo.trim()) return;
    setTodos(prev => [...prev, {
      id: `todo-new-${Date.now()}`,
      text: newTodo.trim(),
      completed: false,
      priority: newPriority,
    }]);
    setNewTodo('');
    setNewPriority('medium');
  }

  function toggleTodo(id: string) {
    setTodos(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  }

  function removeTodo(id: string) {
    setTodos(prev => prev.filter(t => t.id !== id));
  }

  function cyclePriority(id: string) {
    setTodos(prev => prev.map(t =>
      t.id === id ? { ...t, priority: nextPriority(t.priority as Priority) } : t
    ));
  }

  if (loading) {
    return (
      <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
        <div className="space-y-1">
          <SkeletonLine w="200px" h="28px" />
          <SkeletonLine w="280px" h="14px" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[...Array(4)].map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
        <div className="grid lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader><SkeletonLine w="40%" h="16px" /></CardHeader>
              <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
                {[...Array(4)].map((_, i) => <AssignmentSkeleton key={i} />)}
              </div>
            </Card>
          </div>
          <div className="space-y-4">
            <Card>
              <CardHeader><SkeletonLine w="50%" h="16px" /></CardHeader>
              <div className="p-4 space-y-3">
                {[...Array(3)].map((_, i) => <CourseSkeleton key={i} />)}
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">

      {/* Welcome header */}
      <section aria-labelledby="welcome-heading">
        <h1
          id="welcome-heading"
          className="text-xl md:text-2xl font-bold"
          style={{ color: 'var(--t-text)' }}
        >
          {t('welcome', { name: currentStudent.firstName })}
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          Lincoln Park High School · {currentStudent.grade} Grade ·{' '}
          <span className="hidden sm:inline">
            {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
          </span>
          <span className="sm:hidden">
            {today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </span>
        </p>
      </section>

      {/* Quick stats — accent color for neutral items, danger only for missing */}
      <section aria-label="Quick stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={BookOpen}
          label={t('activeCourses')}
          value={courses.length}
          bg="var(--accent-light)"
          fg="var(--accent)"
        />
        <StatCard
          icon={ClipboardList}
          label={t('dueThisWeek')}
          value={pending.length}
          bg="var(--sem-info-bg)"
          fg="var(--sem-info-text)"
        />
        <StatCard
          icon={AlertTriangle}
          label={t('missingWork')}
          value={missing.length}
          bg="var(--sem-danger-bg)"
          fg="var(--sem-danger-text)"
        />
        <StatCard
          icon={TrendingUp}
          label={t('overallGrade')}
          value={`${avgGrade}%`}
          bg="var(--sem-success-bg)"
          fg="var(--sem-success-text)"
        />
      </section>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-4">

          {/* Upcoming assignments */}
          <Card>
            <CardHeader>
              <h2
                className="font-semibold flex items-center gap-2"
                style={{ color: 'var(--t-text)' }}
              >
                <Calendar className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {t('upcomingAssignments')}
              </h2>
            </CardHeader>
            {upcoming.length === 0 ? (
              <div className="flex flex-col items-center py-10 gap-2">
                <CheckCircle2 className="w-8 h-8" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                  {t('noAssignmentsDue')}
                </p>
              </div>
            ) : (
              <div
                className="divide-y"
                style={{ borderColor: 'var(--t-border)' }}
                role="list"
                aria-label="Upcoming assignments"
              >
                {upcoming.map(a => {
                  const dueDate  = new Date(a.dueDate);
                  const daysLeft = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                  return (
                    <Link
                      key={a.id}
                      href={`/assignments/${a.id}`}
                      className="group flex items-center gap-3 px-5 py-3 transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:bg-[var(--t-hover-bg)]"
                      role="listitem"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                          {a.title}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                          {a.courseName} · {a.type}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-0.5">
                        <Badge variant={STATUS_VARIANT[a.status] ?? 'default'}>
                          {STATUS_PREFIX[a.status] ?? a.status}
                        </Badge>
                        <p
                          className="text-xs"
                          style={{ color: daysLeft <= 1 ? 'var(--sem-danger-text)' : 'var(--t-text-muted)' }}
                        >
                          {daysLeft === 0 ? t('dueToday')
                            : daysLeft < 0 ? t('overdue', { count: Math.abs(daysLeft) })
                            : t('daysLeft', { count: daysLeft })}
                        </p>
                      </div>
                      <ArrowRight
                        className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ color: 'var(--accent)' }}
                        aria-hidden="true"
                      />
                    </Link>
                  );
                })}
              </div>
            )}
          </Card>

          {/* My Courses — horizontal carousel on mobile */}
          <Card>
            <CardHeader>
              <h2
                className="font-semibold flex items-center gap-2"
                style={{ color: 'var(--t-text)' }}
              >
                <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {t('myCourses')}
              </h2>
            </CardHeader>

            {courses.length === 0 ? (
              <div className="flex flex-col items-center py-10 gap-2 p-4">
                <PackageOpen className="w-8 h-8" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                  {t('noCoursesYet')}
                </p>
              </div>
            ) : (
              <>
                {/* Mobile: horizontal scroll carousel */}
                <div
                  className="flex sm:hidden gap-3 px-4 pb-4 overflow-x-auto"
                  role="list"
                  aria-label={t('myCourses')}
                  style={{ scrollbarWidth: 'none' }}
                >
                  {courses.slice(0, 4).map(c => (
                    <Link
                      key={c.id}
                      href={`/courses/${c.id}`}
                      className="flex-shrink-0 w-44 flex flex-col gap-2 p-3 rounded-lg transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      style={{ border: '1px solid var(--t-border)', background: 'var(--t-surface)' }}
                      role="listitem"
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                        style={{ backgroundColor: c.color }}
                        aria-hidden="true"
                      >
                        {c.subject.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                          {c.title}
                        </h3>
                        <p className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>
                          {c.teacherName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <ProgressBar
                            value={c.progress}
                            color={c.color}
                            className="flex-1"
                            aria-label={t('courseProgress', { value: c.progress })}
                          />
                          <span className="text-xs shrink-0" style={{ color: 'var(--t-text-muted)' }}>
                            {c.progress}%
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>

                {/* Tablet+: 2-column grid */}
                <div
                  className="hidden sm:grid sm:grid-cols-2 gap-3 p-4"
                  role="list"
                  aria-label={t('myCourses')}
                >
                  {courses.slice(0, 4).map(c => (
                    <Link
                      key={c.id}
                      href={`/courses/${c.id}`}
                      className="flex items-center gap-3 p-3 rounded-lg transition-all hover:shadow-md hover:-translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                      style={{ border: '1px solid var(--t-border)' }}
                      role="listitem"
                    >
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0"
                        style={{ backgroundColor: c.color }}
                        aria-hidden="true"
                      >
                        {c.subject.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                          {c.title}
                        </h3>
                        <p className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>
                          {c.teacherName}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <ProgressBar
                            value={c.progress}
                            color={c.color}
                            className="flex-1"
                            aria-label={t('courseProgress', { value: c.progress })}
                          />
                          <span className="text-xs shrink-0" style={{ color: 'var(--t-text-muted)' }}>
                            {c.progress}%
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </>
            )}
          </Card>
        </div>

        {/* Sidebar column */}
        <div className="space-y-4">

          {/* Todo list */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2
                  className="font-semibold flex items-center gap-2"
                  style={{ color: 'var(--t-text)' }}
                >
                  <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  {t('todoList')}
                </h2>
                <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  {t('completeCount', { done: completedCount, total: todos.length })}
                </span>
              </div>
            </CardHeader>
            <div className="p-4 space-y-2">
              {/* Add-task row with priority selector */}
              <div className="flex gap-2 mb-3">
                <button
                  onClick={() => setNewPriority(nextPriority(newPriority))}
                  className="touch-target rounded-lg shrink-0 transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  aria-label={`Priority: ${PRIORITY_LABELS[newPriority]}. Click to change.`}
                  title={`Priority: ${PRIORITY_LABELS[newPriority]}`}
                >
                  <Flag className="w-4 h-4" style={{ color: PRIORITY_COLORS[newPriority] }} />
                </button>
                <input
                  type="text"
                  value={newTodo}
                  onChange={e => setNewTodo(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTodo()}
                  placeholder={t('addTask')}
                  className="themed-input flex-1 text-sm rounded-lg px-3 py-2 focus:outline-none focus-visible:ring-2"
                  style={{
                    background: 'var(--t-input-bg)',
                    border: '1px solid var(--t-input-border)',
                    color: 'var(--t-text)',
                    '--tw-ring-color': 'var(--accent)',
                  } as React.CSSProperties}
                  aria-label="New task"
                />
                <button
                  onClick={addTodo}
                  className="touch-target text-white rounded-lg transition-colors hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ background: 'var(--accent)' }}
                  aria-label={t('addTask')}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {todos.length === 0 ? (
                <p className="text-sm text-center py-4" style={{ color: 'var(--t-text-muted)' }}>
                  {t('allCaughtUp')}
                </p>
              ) : (
                <ul className="space-y-1.5" aria-label="Tasks">
                  {todos.map(item => {
                    const isOverdue = item.dueDate && new Date(item.dueDate) < today && !item.completed;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 group"
                        style={isOverdue ? { background: 'var(--sem-danger-bg)', borderRadius: '6px', padding: '2px 4px', margin: '0 -4px' } : undefined}
                      >
                        {/* Check toggle — 44px touch target */}
                        <button
                          onClick={() => toggleTodo(item.id)}
                          className="touch-target shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          aria-label={item.completed ? 'Mark incomplete' : 'Mark complete'}
                        >
                          {item.completed
                            ? <CheckCircle className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} />
                            : <Circle className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} />
                          }
                        </button>

                        <span
                          className={`text-sm flex-1 ${item.completed ? 'line-through' : ''}`}
                          style={{ color: item.completed ? 'var(--t-text-muted)' : 'var(--t-text-secondary)' }}
                        >
                          {item.text}
                          {isOverdue && (
                            <span className="ml-1 text-xs" style={{ color: 'var(--sem-danger-text)' }}>
                              {t('taskOverdue')}
                            </span>
                          )}
                        </span>

                        {/* Priority flag — always visible at low opacity on touch */}
                        <button
                          onClick={() => cyclePriority(item.id)}
                          className="touch-target shrink-0 opacity-40 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          aria-label={`Priority: ${PRIORITY_LABELS[item.priority as Priority] ?? item.priority}. Click to change.`}
                          title={`Priority: ${PRIORITY_LABELS[item.priority as Priority] ?? item.priority}`}
                        >
                          <Flag
                            className="w-3.5 h-3.5"
                            style={{ color: PRIORITY_COLORS[item.priority as Priority] ?? 'var(--t-text-muted)' }}
                          />
                        </button>

                        {/* Delete — always visible at low opacity, full on hover/focus (touch-friendly) */}
                        <button
                          onClick={() => removeTodo(item.id)}
                          className="touch-target shrink-0 opacity-40 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                          style={{ color: 'var(--t-text-muted)' }}
                          aria-label={t('deleteTask', { task: item.text })}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          {/* Announcements */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2
                  className="font-semibold flex items-center gap-2"
                  style={{ color: 'var(--t-text)' }}
                >
                  <Bell className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  {t('announcements')}
                </h2>
                <Link
                  href="/notifications"
                  className="text-xs hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                  style={{ color: 'var(--accent)' }}
                >
                  {t('viewAllAnnouncements')}
                </Link>
              </div>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
              {announcements.slice(0, 3).map(a => {
                const isUnread = !readAnnouncements.has(a.id);
                return (
                  <div key={a.id} className="px-5 py-3 relative">
                    {/* Unread indicator */}
                    {isUnread && (
                      <span
                        className="absolute left-2 top-4 w-1.5 h-1.5 rounded-full"
                        style={{ background: 'var(--accent)' }}
                        aria-label={t('unread')}
                      />
                    )}
                    <div className="flex items-center gap-2 mb-1">
                      <Badge
                        variant={a.type === 'district' ? 'primary' : a.type === 'school' ? 'success' : 'purple'}
                      >
                        {a.type}
                      </Badge>
                    </div>
                    <Link
                      href={`/notifications?id=${a.id}`}
                      className="block text-sm font-medium hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded"
                      style={{ color: 'var(--t-text)' }}
                      onClick={() => markRead(a.id)}
                    >
                      {a.title}
                    </Link>
                    <p
                      className="text-xs mt-0.5 line-clamp-2"
                      style={{ color: 'var(--t-text-secondary)' }}
                    >
                      {a.body}
                    </p>
                    <div className="flex items-center justify-between mt-1">
                      <div
                        className="text-xs flex items-center gap-1"
                        style={{ color: 'var(--t-text-muted)' }}
                      >
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        {new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </div>
                      {isUnread && (
                        <button
                          onClick={() => markRead(a.id)}
                          className="text-xs hover:underline focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] rounded"
                          style={{ color: 'var(--accent)' }}
                        >
                          {t('markRead')}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* GPA card — linked to gradebook, with trend */}
          <Link
            href="/gradebook"
            className="block rounded-xl p-5 text-white neon-glow transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            style={{ background: `linear-gradient(135deg, var(--t-gpa-from, #003087), var(--t-gpa-to, #0047bd))` }}
            aria-label={`Current GPA: ${avgGrade}% ${letterGrade}. View gradebook.`}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="text-xs font-medium" style={{ opacity: 0.7 }}>CURRENT GPA</div>
              <ExternalLink className="w-3.5 h-3.5" style={{ opacity: 0.6 }} aria-hidden="true" />
            </div>
            <div className="text-4xl font-bold neon-text">{avgGrade}%</div>
            <div className="text-sm mt-1" style={{ opacity: 0.7 }}>{letterGrade} Average</div>
            {/* Trend indicator */}
            <div className="flex items-center gap-1 mt-2 text-xs" style={{ opacity: 0.85 }}>
              {gpaTrendUp
                ? <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>
                {gpaTrendUp ? '▲' : '▼'} {Math.abs(gpaTrend)} pts from last month
              </span>
            </div>
            {/* Progress toward goal */}
            <div className="mt-3">
              <div className="flex justify-between text-xs mb-1" style={{ opacity: 0.7 }}>
                <span>Goal: 90%</span>
                <span>{avgGrade}/90</span>
              </div>
              <div className="w-full rounded-full h-1.5" style={{ background: 'rgba(255,255,255,0.2)' }}>
                <div
                  className="h-1.5 rounded-full"
                  style={{ width: `${Math.min((avgGrade / 90) * 100, 100)}%`, background: 'rgba(255,255,255,0.8)' }}
                />
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
