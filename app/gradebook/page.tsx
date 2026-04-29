'use client';

import { useState, useEffect } from 'react';
import { BookOpen, ChevronDown, ChevronUp, Loader2, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { useSession } from '@/components/auth/SessionProvider';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface CourseGrade {
  course:   { id: string; title: string; subject: string };
  numeric:  number;
  letter:   string;
  byCategory: Record<string, { earned: number; possible: number }>;
  assignments: Array<{
    id: string; title: string; type: string; pointsPossible: number;
    dueAt: string | null; category: string;
    submission: {
      score: number | null; status: string; feedback: string | null; isLate: boolean;
    } | null;
  }>;
}

interface GradesData {
  studentId: string;
  overallNumeric: number;
  courses: CourseGrade[];
}

function letterColor(letter: string): 'success' | 'warning' | 'danger' | 'default' {
  if (letter.startsWith('A')) return 'success';
  if (letter.startsWith('B')) return 'default';
  if (letter.startsWith('C')) return 'warning';
  return 'danger';
}

function statusIcon(status: string) {
  if (status === 'GRADED' || status === 'RETURNED') return <CheckCircle className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} aria-label="Graded" />;
  if (status === 'SUBMITTED' || status === 'LATE')   return <Clock       className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} aria-label={status} />;
  return <AlertCircle className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} aria-label="Not submitted" />;
}

export default function GradebookPage() {
  const { user }                           = useSession();
  const [data,      setData]               = useState<GradesData | null>(null);
  const [loading,   setLoading]            = useState(true);
  const [expanded,  setExpanded]           = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch('/api/grades')
      .then(r => r.json())
      .then(d => { if (d.ok) setData(d.data); })
      .finally(() => setLoading(false));
  }, []);

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading grades" />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5">
      <section aria-labelledby="grades-heading">
        <h1 id="grades-heading" className="text-xl md:text-2xl font-bold" style={{ color: 'var(--t-text)' }}>
          Gradebook
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          {user ? `${user.firstName} ${user.lastName} · ` : ''}Fall 2025–26
        </p>
      </section>

      {/* Overall GPA */}
      {data && (
        <div
          className="rounded-2xl p-6 text-white neon-glow"
          style={{ background: 'linear-gradient(135deg, var(--t-gpa-from), var(--t-gpa-to))' }}
          aria-label={`Overall GPA: ${data.overallNumeric}%`}
        >
          <div className="flex items-end gap-4">
            <div>
              <p className="text-white/70 text-xs font-semibold mb-1">OVERALL AVERAGE</p>
              <div className="text-5xl font-black tracking-tight">{data.overallNumeric}%</div>
            </div>
            <div className="pb-1">
              <div className="text-2xl font-bold">
                {data.courses.length > 0
                  ? (() => {
                      const n = data.overallNumeric;
                      return n >= 97 ? 'A+' : n >= 93 ? 'A' : n >= 90 ? 'A-' :
                             n >= 87 ? 'B+' : n >= 83 ? 'B' : n >= 80 ? 'B-' :
                             n >= 77 ? 'C+' : n >= 73 ? 'C' : n >= 70 ? 'C-' :
                             n >= 60 ? 'D'  : 'F';
                    })()
                  : '—'}
              </div>
              <div className="text-white/70 text-xs">{data.courses.length} courses</div>
            </div>
          </div>
          <div className="mt-4 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full rounded-full bg-white" style={{ width: `${data.overallNumeric}%` }} />
          </div>
        </div>
      )}

      {/* Per-course accordion */}
      {data?.courses.map(course => {
        const open = expanded.has(course.course.id);
        return (
          <div
            key={course.course.id}
            className="rounded-2xl overflow-hidden"
            style={{ border: '1px solid var(--t-border)' }}
          >
            {/* Header */}
            <button
              onClick={() => toggle(course.course.id)}
              className="w-full flex items-center gap-4 px-5 py-4"
              style={{ background: 'var(--t-surface)', color: 'var(--t-text)' }}
              aria-expanded={open}
            >
              <BookOpen className="w-5 h-5 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <div className="flex-1 text-left min-w-0">
                <div className="font-semibold truncate">{course.course.title}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                  {course.course.subject}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="text-lg font-bold" style={{ color: 'var(--accent)' }}>{course.numeric}%</div>
                  <Badge variant={letterColor(course.letter)}>{course.letter}</Badge>
                </div>
                {open
                  ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />
                  : <ChevronDown className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />}
              </div>
            </button>

            {/* Assignment rows */}
            {open && (
              <div role="table" aria-label={`${course.course.title} assignments`}>
                <div
                  role="row"
                  className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-2 text-xs font-semibold"
                  style={{ background: 'var(--t-tab-bg)', color: 'var(--t-text-secondary)', borderTop: '1px solid var(--t-border)' }}
                >
                  <span role="columnheader">Assignment</span>
                  <span role="columnheader" className="text-right">Points</span>
                  <span role="columnheader" className="text-right">Score</span>
                  <span role="columnheader" className="text-right">Status</span>
                </div>
                {course.assignments.map(a => {
                  const sub     = a.submission;
                  const score   = sub?.score ?? null;
                  const pct     = score !== null ? Math.round((score / a.pointsPossible) * 100) : null;
                  const isLate  = sub?.isLate ?? false;

                  return (
                    <div
                      key={a.id}
                      role="row"
                      className="grid grid-cols-[1fr_auto_auto_auto] gap-4 px-5 py-3 text-sm border-t"
                      style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface)' }}
                    >
                      <div role="cell" className="min-w-0">
                        <div className="font-medium truncate" style={{ color: 'var(--t-text)' }}>{a.title}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[11px] capitalize" style={{ color: 'var(--t-text-secondary)' }}>{a.type.replace(/_/g, ' ')}</span>
                          {isLate && <Badge variant="warning" className="text-[10px]">Late</Badge>}
                          {a.dueAt && (
                            <span className="text-[11px]" style={{ color: 'var(--t-text-secondary)' }}>
                              Due {new Date(a.dueAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                            </span>
                          )}
                        </div>
                        {sub?.feedback && (
                          <p className="text-[11px] mt-1 italic line-clamp-2" style={{ color: 'var(--t-text-secondary)' }}>
                            &#8220;{sub.feedback}&#8221;
                          </p>
                        )}
                      </div>
                      <div role="cell" className="text-right text-sm self-center" style={{ color: 'var(--t-text-secondary)' }}>
                        {a.pointsPossible}
                      </div>
                      <div role="cell" className="text-right self-center">
                        {score !== null ? (
                          <div>
                            <span className="font-bold" style={{ color: 'var(--t-text)' }}>{score}</span>
                            {pct !== null && (
                              <span className="text-xs ml-1" style={{ color: 'var(--t-text-secondary)' }}>({pct}%)</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>—</span>
                        )}
                      </div>
                      <div role="cell" className="flex justify-end items-center self-center">
                        {sub ? statusIcon(sub.status) : statusIcon('none')}
                      </div>
                    </div>
                  );
                })}

                {/* Category summary */}
                {Object.keys(course.byCategory).length > 0 && (
                  <div className="px-5 py-3 border-t" style={{ borderColor: 'var(--t-border)', background: 'var(--t-tab-bg)' }}>
                    <p className="text-xs font-semibold mb-2" style={{ color: 'var(--t-text-secondary)' }}>BY CATEGORY</p>
                    <div className="space-y-1.5">
                      {Object.entries(course.byCategory).map(([cat, { earned, possible }]) => (
                        <ProgressBar
                          key={cat}
                          label={`${cat}: ${earned}/${possible}`}
                          value={earned}
                          max={possible}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
