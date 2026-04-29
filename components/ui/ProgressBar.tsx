'use client';

import * as Progress from '@radix-ui/react-progress';
import { clsx } from 'clsx';

export function ProgressBar({ value, max = 100, color, label, className }: {
  value: number;
  max?: number;
  color?: string;
  label?: string;
  className?: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(100, Math.round((value / max) * 100))) : 0;
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between text-xs mb-1" style={{ color: 'var(--t-text-secondary)' }}>
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <Progress.Root
        className="h-2 rounded-full overflow-hidden"
        style={{ background: 'var(--t-progress-bg)' }}
        value={pct}
        aria-label={label || `${pct}% complete`}
      >
        <Progress.Indicator
          className={clsx('h-full rounded-full transition-all duration-500 progress-glow')}
          style={{ width: `${pct}%`, backgroundColor: color || 'var(--accent)' }}
        />
      </Progress.Root>
    </div>
  );
}
