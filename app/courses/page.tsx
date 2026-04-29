'use client';

import { useState, useEffect } from 'react';
import { BookOpen, Plus, Search, Loader2 } from 'lucide-react';
import { CourseCard } from '@/components/courses/CourseCard';
import { useSession } from '@/components/auth/SessionProvider';
import type { Course } from '@/lib/data/courses';

export default function CoursesPage() {
  const { user } = useSession();
  const [courses,  setCourses]  = useState<Course[]>([]);
  const [loading,  setLoading]  = useState(true);
  const [search,   setSearch]   = useState('');
  const [subject,  setSubject]  = useState('');

  useEffect(() => {
    const params = new URLSearchParams();
    if (search)  params.set('search',  search);
    if (subject) params.set('subject', subject);

    setLoading(true);
    fetch(`/api/courses?${params}`)
      .then(r => r.json())
      .then(d => { if (d.ok) setCourses(d.data.courses); })
      .finally(() => setLoading(false));
  }, [search, subject]);

  const isTeacherOrAdmin = user?.roles?.some(r =>
    ['teacher', 'school_admin', 'super_admin'].includes(r),
  );

  const subjects = [...new Set(courses.map(c => c.subject))].sort();

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <section aria-labelledby="courses-heading">
          <h1 id="courses-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <BookOpen className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            My Courses
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            {courses.length} course{courses.length !== 1 ? 's' : ''} this term
          </p>
        </section>
        {isTeacherOrAdmin && (
          <button
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-medium"
            style={{ background: 'var(--accent)' }}
            onClick={() => alert('Course creation form coming soon')}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            New Course
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />
          <input
            type="search"
            placeholder="Search courses…"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
            aria-label="Search courses"
          />
        </div>
        <select
          value={subject}
          onChange={e => setSubject(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm outline-none"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
          aria-label="Filter by subject"
        >
          <option value="">All subjects</option>
          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading courses" />
        </div>
      ) : courses.length === 0 ? (
        <div className="text-center py-16 text-sm" style={{ color: 'var(--t-text-secondary)' }}>
          No courses found.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" role="list" aria-label="Course list">
          {courses.map(course => (
            <div key={course.id} role="listitem">
              <CourseCard course={course} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
