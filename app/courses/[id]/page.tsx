'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { ArrowLeft, BookOpen, Users, MapPin, Clock, Loader2, ChevronDown, ChevronRight, MessageSquare } from 'lucide-react';
import { ContentViewer } from '@/components/courses/ContentViewer';
import { Alert } from '@/components/ui/Alert';
import { DiscussionBoard } from '@/components/discussions/DiscussionBoard';
import * as Tabs from '@radix-ui/react-tabs';
import { useSession } from '@/components/auth/SessionProvider';
import type { Course, CourseUnit, ContentItem } from '@/lib/data/courses';

interface CourseWithUnits extends Course {
  units: CourseUnit[];
}

const DAYS_SHORT: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed',
  Thursday: 'Thu', Friday: 'Fri',
};

export default function CourseDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useSession();

  const [course,        setCourse]        = useState<CourseWithUnits | null>(null);
  const [content,       setContent]       = useState<ContentItem[]>([]);
  const [completed,     setCompleted]     = useState<Set<string>>(new Set());
  const [loading,       setLoading]       = useState(true);
  const [contentError,  setContentError]  = useState<string | null>(null);
  const [openUnit,      setOpenUnit]      = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/courses/${id}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        if (d.ok) {
          setCourse(d.data);
          const first = d.data.units?.find((u: CourseUnit) => u.isPublished);
          if (first) setOpenUnit(first.id);
        }
      })
      .catch(() => { /* course-not-found already handled by null check below */ })
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!openUnit) return;
    setContentError(null);
    fetch(`/api/courses/${id}/units/${openUnit}/content`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => { if (d.ok) setContent(d.data); })
      .catch(() => setContentError('Failed to load unit content. Please try again.'));
  }, [id, openUnit]);

  function handleComplete(contentId: string) {
    setCompleted(prev => new Set([...prev, contentId]));
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="p-6">
        <Link href="/courses" className="text-sm flex items-center gap-1" style={{ color: 'var(--accent)' }}>
          <ArrowLeft className="w-4 h-4" /> Back to courses
        </Link>
        <p className="mt-4 text-sm" style={{ color: 'var(--sem-danger-text)' }}>Course not found.</p>
      </div>
    );
  }

  const schedStr = course.schedule
    .map(s => `${DAYS_SHORT[s.day] ?? s.day} ${s.startTime}–${s.endTime}`)
    .join(', ');

  const totalItems  = content.length;
  const doneItems   = content.filter(c => completed.has(c.id)).length;
  const progressPct = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-4">
      {/* Breadcrumb */}
      <Link href="/courses" className="text-sm flex items-center gap-1" style={{ color: 'var(--t-text-secondary)' }}>
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        Courses
      </Link>

      {/* Hero */}
      <div
        className="rounded-2xl p-6 text-white neon-glow"
        style={{ background: 'linear-gradient(135deg, var(--t-gpa-from), var(--t-gpa-to))' }}
      >
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <BookOpen className="w-6 h-6 text-white" aria-hidden="true" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white/70 text-xs font-medium mb-0.5">{course.code}</p>
            <h1 className="text-xl font-bold leading-tight">{course.title}</h1>
            {course.description && (
              <p className="text-white/80 text-sm mt-1 line-clamp-2">{course.description}</p>
            )}
            <div className="flex flex-wrap gap-4 mt-3 text-white/80 text-xs">
              {course.room     && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" aria-hidden="true" />Room {course.room}</span>}
              {schedStr        && <span className="flex items-center gap-1"><Clock  className="w-3 h-3" aria-hidden="true" />{schedStr}</span>}
              <span className="flex items-center gap-1"><Users className="w-3 h-3" aria-hidden="true" />{course.maxEnrollment} seats</span>
            </div>
          </div>
          {totalItems > 0 && (
            <div className="text-right shrink-0">
              <div className="text-2xl font-bold">{progressPct}%</div>
              <div className="text-white/70 text-xs">{doneItems}/{totalItems} done</div>
            </div>
          )}
        </div>
        {totalItems > 0 && (
          <div className="mt-4 h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full rounded-full bg-white transition-all" style={{ width: `${progressPct}%` }} />
          </div>
        )}
      </div>

      {/* Tabs */}
      <Tabs.Root defaultValue="content" className="space-y-4">
        <Tabs.List className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--t-tab-bg)' }} aria-label="Course sections">
          {[
            { value: 'content',     label: 'Content' },
            { value: 'discussions', label: 'Discussions' },
            { value: 'units',       label: 'Units' },
            { value: 'syllabus',    label: 'Syllabus' },
          ].map(t => (
            <Tabs.Trigger
              key={t.value}
              value={t.value}
              className="flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold"
              style={{ color: 'var(--t-text-muted)' }}
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Content tab */}
        <Tabs.Content value="content">
          {contentError && (
            <Alert variant="danger" onDismiss={() => setContentError(null)} className="mb-3">
              {contentError}
            </Alert>
          )}
          <div style={{ height: '60vh', minHeight: 400 }}>
            <ContentViewer
              items={content}
              completedIds={completed}
              onComplete={handleComplete}
            />
          </div>
        </Tabs.Content>

        {/* Discussions tab */}
        <Tabs.Content value="discussions">
          <DiscussionBoard
            courseId={id}
            isTeacher={user?.roles.includes('teacher') ?? false}
            currentUserId={user?.userId ?? ''}
            currentUserName={user ? `${user.firstName} ${user.lastName}` : ''}
          />
        </Tabs.Content>

        {/* Units tab — accordion */}
        <Tabs.Content value="units">
          <div className="space-y-2">
            {course.units.length === 0 && (
              <p className="text-sm py-8 text-center" style={{ color: 'var(--t-text-secondary)' }}>No units yet.</p>
            )}
            {course.units.map(unit => (
              <div
                key={unit.id}
                className="rounded-xl overflow-hidden"
                style={{ border: '1px solid var(--t-border)' }}
              >
                <button
                  onClick={() => {
                    setOpenUnit(openUnit === unit.id ? null : unit.id);
                  }}
                  className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium"
                  style={{ background: 'var(--t-surface)', color: 'var(--t-text)' }}
                  aria-expanded={openUnit === unit.id}
                >
                  <span>{unit.title}</span>
                  {openUnit === unit.id
                    ? <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    : <ChevronRight className="w-4 h-4" aria-hidden="true" />}
                </button>
                {openUnit === unit.id && (
                  <div className="px-4 py-3 border-t text-sm" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text-secondary)' }}>
                    {unit.description ?? 'No description.'}
                  </div>
                )}
              </div>
            ))}
          </div>
        </Tabs.Content>

        {/* Syllabus tab */}
        <Tabs.Content value="syllabus">
          <div className="rounded-xl p-6" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
            {course.syllabus
              ? <div className="prose prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: course.syllabus }} />
              : <p className="text-sm text-center py-8" style={{ color: 'var(--t-text-secondary)' }}>No syllabus uploaded yet.</p>}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
