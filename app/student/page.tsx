'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
  BookOpen, ClipboardList, AlertTriangle, TrendingUp,
  Calendar, Bell, ArrowRight, CheckCircle2, Clock,
  Plus, Circle, CheckCircle, Trash2,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData, courseGrades } from '@/lib/data/generators';

function StatCard({ icon: Icon, label, value, bg, fg }: {
  icon: React.ElementType; label: string; value: string | number; bg: string; fg: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg }} aria-hidden="true">
        <Icon className="w-5 h-5" style={{ color: fg }} />
      </div>
      <div>
        <div className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>{value}</div>
        <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
      </div>
    </Card>
  );
}

export default function StudentDashboard() {
  const t = useTranslations('dashboard');
  const [todos, setTodos] = useState(mockData.todos);
  const [newTodo, setNewTodo] = useState('');

  const { courses, assignments, announcements, currentStudent } = mockData;
  const pending = assignments.filter(a => a.status === 'pending');
  const missing = assignments.filter(a => a.status === 'missing');
  const avgGrade = Math.round(Object.values(courseGrades).reduce((s, v) => s + v, 0) / Object.values(courseGrades).length);
  const letterGrade = avgGrade >= 97 ? 'A+' : avgGrade >= 93 ? 'A' : avgGrade >= 90 ? 'A-' : avgGrade >= 87 ? 'B+' : avgGrade >= 83 ? 'B' : avgGrade >= 80 ? 'B-' : avgGrade >= 77 ? 'C+' : avgGrade >= 73 ? 'C' : avgGrade >= 70 ? 'C-' : avgGrade >= 60 ? 'D' : 'F';

  const upcoming = assignments
    .filter(a => a.status === 'pending' || a.status === 'missing')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 5);

  const today = new Date();

  function addTodo() {
    if (!newTodo.trim()) return;
    setTodos(prev => [...prev, {
      id: `todo-new-${Date.now()}`,
      text: newTodo.trim(),
      completed: false,
      priority: 'medium' as const,
    }]);
    setNewTodo('');
  }

  function toggleTodo(id: string) {
    setTodos(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  }

  function removeTodo(id: string) {
    setTodos(prev => prev.filter(t => t.id !== id));
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <section aria-labelledby="welcome-heading">
        <h1 id="welcome-heading" className="text-xl md:text-2xl font-bold" style={{ color: 'var(--t-text)' }}>
          {t('welcome', { name: currentStudent.firstName })}
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          Lincoln Park High School · {currentStudent.grade} Grade ·{' '}
          <span className="hidden sm:inline">{today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
          <span className="sm:hidden">{today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
        </p>
      </section>

      <section aria-label="Quick stats" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={BookOpen}     label={t('activeCourses')} value={courses.length}    bg="var(--accent)"          fg="white" />
        <StatCard icon={ClipboardList} label={t('dueThisWeek')}  value={pending.length}    bg="var(--sem-danger-bg)"   fg="var(--sem-danger-text)" />
        <StatCard icon={AlertTriangle} label={t('missingWork')}  value={missing.length}    bg="var(--sem-warning-bg)"  fg="var(--sem-warning-text)" />
        <StatCard icon={TrendingUp}    label={t('overallGrade')} value={`${avgGrade}%`}    bg="var(--sem-success-bg)"  fg="var(--sem-success-text)" />
      </section>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <Calendar className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {t('upcomingAssignments')}
              </h2>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list" aria-label="Upcoming assignments">
              {upcoming.map(a => {
                const dueDate = new Date(a.dueDate);
                const daysLeft = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                return (
                  <div key={a.id} className="flex items-center gap-3 px-5 py-3 transition-colors" style={{ '--hover-bg': 'var(--t-hover-bg)' } as React.CSSProperties}
                    onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
                    onMouseLeave={e => (e.currentTarget.style.background = '')}
                    role="listitem">
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>{a.title}</div>
                      <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{a.courseName} · {a.type}</div>
                    </div>
                    <div className="text-right shrink-0 space-y-0.5">
                      <Badge variant={a.status === 'missing' ? 'danger' : a.status === 'pending' ? 'warning' : 'default'}>{a.status}</Badge>
                      <div className="text-xs" style={{ color: daysLeft <= 1 ? 'var(--sem-danger-text)' : 'var(--t-text-muted)' }}>
                        {daysLeft === 0 ? 'Due today' : daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                My Courses
              </h2>
            </CardHeader>
            <div className="grid sm:grid-cols-2 gap-3 p-4" role="list" aria-label="Courses">
              {courses.slice(0, 4).map(c => (
                <div key={c.id} className="flex items-center gap-3 p-3 rounded-lg transition-all" style={{ border: '1px solid var(--t-border)' }} role="listitem">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0" style={{ backgroundColor: c.color }} aria-hidden="true">
                    {c.subject.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>{c.title}</div>
                    <div className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>{c.teacherName}</div>
                    <ProgressBar value={c.progress} color={c.color} className="mt-1.5" />
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {t('todoList')}
              </h2>
            </CardHeader>
            <div className="p-4 space-y-2">
              <div className="flex gap-2 mb-3">
                <input
                  type="text"
                  value={newTodo}
                  onChange={e => setNewTodo(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTodo()}
                  placeholder={t('addTask')}
                  className="themed-input flex-1 text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2"
                  style={{
                    background: 'var(--t-input-bg)',
                    border: '1px solid var(--t-input-border)',
                    color: 'var(--t-text)',
                    '--tw-ring-color': 'var(--accent)',
                  } as React.CSSProperties}
                  aria-label="New task"
                />
                <button onClick={addTodo} className="p-2 text-white rounded-lg transition-colors" style={{ background: 'var(--accent)' }} aria-label="Add task">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <ul className="space-y-1.5" aria-label="Tasks">
                {todos.map(t => (
                  <li key={t.id} className="flex items-center gap-2 group">
                    <button onClick={() => toggleTodo(t.id)} className="shrink-0" aria-label={t.completed ? 'Mark incomplete' : 'Mark complete'}>
                      {t.completed
                        ? <CheckCircle className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} />
                        : <Circle className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} />
                      }
                    </button>
                    <span className={`text-sm flex-1 ${t.completed ? 'line-through' : ''}`} style={{ color: t.completed ? 'var(--t-text-muted)' : 'var(--t-text-secondary)' }}>
                      {t.text}
                    </span>
                    {t.priority === 'high' && <Badge variant="danger">!</Badge>}
                    <button onClick={() => removeTodo(t.id)} className="opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all" style={{ color: 'var(--t-text-muted)' }} aria-label={`Delete task: ${t.text}`}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <Bell className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                {t('announcements')}
              </h2>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
              {announcements.slice(0, 3).map(a => (
                <div key={a.id} className="px-5 py-3">
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={a.type === 'district' ? 'primary' : a.type === 'school' ? 'success' : 'purple'}>{a.type}</Badge>
                  </div>
                  <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{a.title}</div>
                  <div className="text-xs mt-0.5 line-clamp-2" style={{ color: 'var(--t-text-secondary)' }}>{a.body}</div>
                  <div className="text-xs mt-1 flex items-center gap-1" style={{ color: 'var(--t-text-muted)' }}>
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {new Date(a.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <div className="rounded-xl p-5 text-white neon-glow" style={{ background: `linear-gradient(135deg, var(--t-gpa-from, #003087), var(--t-gpa-to, #0047bd))`, color: '#fff' }}>
            <div className="text-xs font-medium mb-1" style={{ opacity: 0.7 }}>CURRENT GPA</div>
            <div className="text-4xl font-bold neon-text">{avgGrade}%</div>
            <div className="text-sm mt-1" style={{ opacity: 0.7 }}>{letterGrade} Average</div>
          </div>
        </div>
      </div>
    </div>
  );
}
