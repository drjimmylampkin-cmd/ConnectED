'use client';

import { memo } from 'react';

interface GradeDistributionChartProps {
  distribution: Record<string, number>;
  title?: string;
}

const GRADE_COLORS: Record<string, string> = {
  'A (90-100)': '#22c55e',
  'B (80-89)': '#3b82f6',
  'C (70-79)': '#f59e0b',
  'D (60-69)': '#ef4444',
  'F (<60)': '#6b7280',
};

export const GradeDistributionChart = memo(function GradeDistributionChart({ distribution, title = 'Grade Distribution' }: GradeDistributionChartProps) {
  const total = Object.values(distribution).reduce((a, b) => a + b, 0);
  if (total === 0) return null;

  const entries = Object.entries(distribution);

  return (
    <div className="space-y-3">
      {title && (
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h3>
      )}
      <div className="space-y-2" role="list" aria-label={title}>
        {entries.map(([grade, count]) => {
          const pct = (count / total) * 100;
          const color = GRADE_COLORS[grade] ?? 'var(--accent)';
          return (
            <div key={grade} role="listitem">
              <div className="flex items-center justify-between text-xs mb-1">
                <span style={{ color: 'var(--t-text-secondary)' }}>{grade}</span>
                <span className="font-medium" style={{ color: 'var(--t-text)' }}>
                  {count} ({pct.toFixed(1)}%)
                </span>
              </div>
              <div
                className="h-2 rounded-full overflow-hidden"
                style={{ background: 'var(--t-surface-alt)' }}
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${grade}: ${pct.toFixed(1)}%`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${pct}%`, background: color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});
