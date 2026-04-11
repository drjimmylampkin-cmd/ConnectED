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
  const pct = Math.min(100, Math.round((value / max) * 100));
  return (
    <div className={className}>
      {label && (
        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <Progress.Root
        className="h-2 bg-gray-100 rounded-full overflow-hidden"
        value={pct}
        aria-label={label || `${pct}% complete`}
      >
        <Progress.Indicator
          className={clsx('h-full rounded-full transition-all duration-500')}
          style={{ width: `${pct}%`, backgroundColor: color || '#003087' }}
        />
      </Progress.Root>
    </div>
  );
}
