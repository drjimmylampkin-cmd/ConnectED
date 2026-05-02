import { memo } from 'react';
import Link from 'next/link';
import { Clock, Users, MapPin } from 'lucide-react';
import type { Course } from '@/lib/data/courses';

const SUBJECT_COLORS: Record<string, { bg: string; fg: string }> = {
  Mathematics: { bg: 'var(--sem-primary-bg,  rgba(0,48,135,0.1))', fg: '#003087' },
  English:     { bg: 'var(--sem-success-bg)',  fg: 'var(--sem-success-text)' },
  Science:     { bg: 'var(--sem-info-bg,    rgba(6,182,212,0.1))',  fg: '#0891b2' },
  History:     { bg: 'var(--sem-warning-bg)', fg: 'var(--sem-warning-text)' },
  Spanish:     { bg: 'rgba(168,85,247,0.12)',  fg: '#7c3aed' },
  default:     { bg: 'var(--t-tab-bg)',        fg: 'var(--t-text-secondary)' },
};

function subjectColor(subject: string) {
  return SUBJECT_COLORS[subject] ?? SUBJECT_COLORS.default;
}

interface Props {
  course: Course;
  enrollmentCount?: number;
  showActions?: boolean;
}

export const CourseCard = memo(function CourseCard({ course, enrollmentCount, showActions = false }: Props) {
  const color = subjectColor(course.subject);
  const days  = [...new Set(course.schedule.map(s => s.day.slice(0, 3)))].join(' · ');

  return (
    <Link
      href={`/courses/${course.id}`}
      className="block rounded-2xl overflow-hidden transition-all hover:shadow-md"
      style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--t-border)')}
    >
      {/* Color stripe */}
      <div className="h-2" style={{ background: color.fg }} />

      <div className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1">
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full"
              style={{ background: color.bg, color: color.fg }}
            >
              {course.subject}
            </span>
            <h3 className="text-sm font-semibold mt-1.5 leading-snug" style={{ color: 'var(--t-text)' }}>
              {course.title}
            </h3>
            <p className="text-[11px] mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
              {course.code}
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-lg font-bold" style={{ color: 'var(--accent)' }}>
              {course.credits}
            </div>
            <div className="text-[10px]" style={{ color: 'var(--t-text-secondary)' }}>credits</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--t-text-secondary)' }}>
          {course.room && (
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              Room {course.room}
            </span>
          )}
          {days && (
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              {days}
            </span>
          )}
          {enrollmentCount !== undefined && (
            <span className="flex items-center gap-1">
              <Users className="w-3 h-3" aria-hidden="true" />
              {enrollmentCount}/{course.maxEnrollment}
            </span>
          )}
        </div>

        {course.description && (
          <p className="text-xs line-clamp-2" style={{ color: 'var(--t-text-secondary)' }}>
            {course.description}
          </p>
        )}
      </div>
    </Link>
  );
});
