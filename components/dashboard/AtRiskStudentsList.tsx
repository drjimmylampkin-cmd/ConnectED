'use client';

import { memo } from 'react';
import { AlertCircle, ChevronRight } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface AtRiskStudent {
  id: string;
  name: string;
  tier: string;
  score: number;
  courseTitle?: string;
}

interface AtRiskStudentsListProps {
  students: AtRiskStudent[];
  onViewStudent?: (id: string) => void;
}

const TIER_VARIANT: Record<string, 'danger' | 'warning' | 'default' | 'success'> = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'success',
};

export const AtRiskStudentsList = memo(function AtRiskStudentsList({ students, onViewStudent }: AtRiskStudentsListProps) {
  const sorted = [...students].sort((a, b) => b.score - a.score);

  return (
    <Card>
      <CardHeader>
        <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <AlertCircle className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
          At-Risk Students
        </h2>
      </CardHeader>

      {sorted.length === 0 ? (
        <div className="px-5 py-6 text-sm text-center" style={{ color: 'var(--t-text-muted)' }}>
          No at-risk students identified.
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list">
          {sorted.map(student => (
            <button
              key={student.id}
              onClick={() => onViewStudent?.(student.id)}
              className="w-full flex items-center gap-3 px-5 py-3 text-left transition-colors"
              style={{ cursor: onViewStudent ? 'pointer' : 'default' }}
              onMouseEnter={e => { if (onViewStudent) (e.currentTarget.style.background = 'var(--t-hover-bg)'); }}
              onMouseLeave={e => { (e.currentTarget.style.background = ''); }}
              role="listitem"
              aria-label={`${student.name} — ${student.tier} risk`}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}
                aria-hidden="true"
              >
                {student.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                    {student.name}
                  </span>
                  <Badge variant={TIER_VARIANT[student.tier] ?? 'default'} className="shrink-0">
                    {student.tier}
                  </Badge>
                </div>
                {student.courseTitle && (
                  <div className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>
                    {student.courseTitle}
                  </div>
                )}
                <div className="mt-1">
                  <ProgressBar
                    value={Math.round(student.score * 100)}
                    max={100}
                    color={
                      student.tier === 'critical' || student.tier === 'high'
                        ? 'var(--sem-danger-text)'
                        : student.tier === 'medium'
                          ? 'var(--sem-warning-text)'
                          : 'var(--sem-success-text)'
                    }
                  />
                </div>
              </div>
              {onViewStudent && (
                <ChevronRight className="w-4 h-4 shrink-0" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
              )}
            </button>
          ))}
        </div>
      )}
    </Card>
  );
});
