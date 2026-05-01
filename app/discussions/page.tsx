'use client';

/**
 * Discussions Hub — cross-course view of all discussion activity.
 * Teacher: full participation analytics, quick-grade links, draft management.
 * Student: all active prompts across enrolled courses, completion tracking.
 */

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessagesSquare, BookOpen, Clock, Users, Award,
  Loader2, ChevronRight, AlertCircle, Check, Pin,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { trackClient } from '@/lib/analytics/track';
import { useSession } from '@/components/auth/SessionProvider';

// Demo course list matching lib/data/courses.ts seeds
const DEMO_COURSES = [
  { id: '00000000-0000-0000-0000-000000000031', code: 'MATH-302', title: 'Algebra II Honors' },
  { id: '00000000-0000-0000-0000-000000000032', code: 'ELA-401',  title: 'AP English Language & Composition' },
  { id: '00000000-0000-0000-0000-000000000033', code: 'SCI-210',  title: 'AP Biology' },
];

interface Prompt {
  id: string;
  courseId: string;
  title: string;
  type: string;
  dueAt: string | null;
  pointsPossible: number;
  minWords: number;
  peerRepliesRequired: number;
  isPublished: boolean;
  isPinned: boolean;
  myPostId: string | null;
  replyCount: number;
  stats?: { postCount: number; studentCount: number; avgWordCount: number; replyCount: number };
}

const TYPE_LABELS: Record<string, string> = {
  discussion: 'Discussion',
  reflection: 'Reflection',
  debate:     'Debate',
  q_and_a:   'Q&A',
};
const TYPE_VARIANTS: Record<string, string> = {
  discussion: 'info',
  reflection: 'default',
  debate:     'warning',
  q_and_a:   'success',
};

export default function DiscussionsHubPage() {
  const { user } = useSession();
  const [byCourseid, setByCourseid] = useState<Record<string, Prompt[]>>({});
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState<string | null>(null);
  const [filter,     setFilter]     = useState<'all' | 'pending' | 'completed'>('all');

  const IS_TEACHER = user?.roles.includes('teacher') ?? false;

  useEffect(() => {
    trackClient('page.view', { page: 'discussions_hub' });
    setLoading(true);

    Promise.all(
      DEMO_COURSES.map(c =>
        fetch(`/api/courses/${c.id}/discussions`)
          .then(r => r.ok ? r.json() : null)
          .then(j => ({ courseId: c.id, prompts: (j?.data ?? []) as Prompt[] }))
          .catch(() => ({ courseId: c.id, prompts: [] }))
      )
    ).then(results => {
      const map: Record<string, Prompt[]> = {};
      for (const { courseId, prompts } of results) {
        map[courseId] = prompts;
      }
      setByCourseid(map);
    }).catch(() => setError('Failed to load discussions.')).finally(() => setLoading(false));
  }, []);

  const allPrompts = Object.values(byCourseid).flat();
  const published  = allPrompts.filter(p => p.isPublished);
  const pending    = published.filter(p => !p.myPostId);
  const completed  = published.filter(p => p.myPostId);

  const filtered = filter === 'all'       ? published
                 : filter === 'pending'   ? pending
                 : completed;

  // Aggregate stats
  const totalPosts   = allPrompts.reduce((s, p) => s + (p.stats?.postCount ?? 0), 0);
  const totalStudents = allPrompts.reduce((s, p) => s + (p.stats?.studentCount ?? 0), 0);

  function courseFor(courseId: string) {
    return DEMO_COURSES.find(c => c.id === courseId);
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <MessagesSquare className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            Discussions
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
            All discussion prompts across your courses
          </p>
        </div>
      </div>

      {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      {/* Stats row */}
      {!loading && (
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Active Prompts',  value: published.length,        icon: MessagesSquare },
            { label: !IS_TEACHER ? 'Completed' : 'Total Posts', value: !IS_TEACHER ? completed.length : totalPosts, icon: !IS_TEACHER ? Check : Users },
            { label: !IS_TEACHER ? 'Pending',   value: !IS_TEACHER ? pending.length  : totalStudents, icon: AlertCircle },
          ].map(s => (
            <Card key={s.label}>
              <CardContent className="py-3 flex items-center gap-3">
                <s.icon className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                <div>
                  <p className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{s.value}</p>
                  <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{s.label}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filter tabs — student only */}
      {!IS_TEACHER && (
        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--t-border)', width: 'fit-content' }}>
          {(['all', 'pending', 'completed'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-4 py-1.5 text-sm capitalize transition-colors"
              style={{
                background: filter === f ? 'var(--accent)'       : 'var(--t-surface)',
                color:      filter === f ? 'white'               : 'var(--t-text-secondary)',
              }}
            >
              {f === 'all' ? `All (${published.length})` : f === 'pending' ? `Pending (${pending.length})` : `Done (${completed.length})`}
            </button>
          ))}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl" style={{ border: '2px dashed var(--t-border)' }}>
          <MessagesSquare className="w-10 h-10 mb-3 opacity-30" style={{ color: 'var(--t-text-muted)' }} />
          <p className="font-semibold mb-1" style={{ color: 'var(--t-text)' }}>
            {filter === 'pending' ? 'All caught up!' : 'No discussions yet'}
          </p>
          <p className="text-sm" style={{ color: 'var(--t-text-muted)' }}>
            {filter === 'pending' ? "You've responded to all active prompts." : 'Check back after your teacher posts a prompt.'}
          </p>
        </div>
      ) : (
        // Group by course
        DEMO_COURSES.map(course => {
          const coursePrompts = filtered.filter(p => p.courseId === course.id);
          if (coursePrompts.length === 0) return null;
          return (
            <Card key={course.id}>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" style={{ color: 'var(--accent)' }} />
                  <Link href={`/courses/${course.id}`} className="text-sm font-semibold hover:underline" style={{ color: 'var(--t-text)' }}>
                    {course.code} — {course.title}
                  </Link>
                  <Badge variant="default">{coursePrompts.length}</Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {coursePrompts.map((prompt, i) => {
                  const overdue = prompt.dueAt && new Date(prompt.dueAt) < new Date();
                  return (
                    <Link
                      key={prompt.id}
                      href={`/courses/${course.id}?tab=discussions`}
                      className="flex items-center gap-4 px-5 py-4 transition-colors hover:opacity-80"
                      style={{ borderBottom: i < coursePrompts.length - 1 ? '1px solid var(--t-border)' : undefined }}
                    >
                      {/* Status icon */}
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                        style={{ background: prompt.myPostId ? 'var(--sem-success-bg)' : 'var(--t-accent-light)' }}
                      >
                        {prompt.myPostId
                          ? <Check className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} />
                          : <MessagesSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} />}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-0.5">
                          {prompt.isPinned && <Pin className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />}
                          <span className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                            {prompt.title}
                          </span>
                          <Badge variant={TYPE_VARIANTS[prompt.type] as 'info' | 'default' | 'warning' | 'success'}>
                            {TYPE_LABELS[prompt.type]}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 text-[10px] flex-wrap" style={{ color: 'var(--t-text-muted)' }}>
                          <span>{prompt.pointsPossible} pts</span>
                          <span>{prompt.minWords}+ words</span>
                          {prompt.dueAt && (
                            <span className="flex items-center gap-0.5" style={{ color: overdue ? 'var(--sem-danger-text)' : undefined }}>
                              <Clock className="w-2.5 h-2.5" />
                              {overdue ? 'Overdue: ' : 'Due: '}{new Date(prompt.dueAt).toLocaleDateString()}
                            </span>
                          )}
                          {prompt.stats && (
                            <span className="flex items-center gap-0.5">
                              <Users className="w-2.5 h-2.5" /> {prompt.stats.postCount} posts
                            </span>
                          )}
                        </div>
                      </div>

                      <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--t-text-muted)' }} />
                    </Link>
                  );
                })}
              </CardContent>
            </Card>
          );
        })
      )}
    </div>
  );
}
