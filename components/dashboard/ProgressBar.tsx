'use client';

interface SegmentedProgressProps {
  segments: Array<{ label: string; value: number; color: string }>;
  total: number;
  showLabels?: boolean;
}

export function SegmentedProgress({ segments, total, showLabels = true }: SegmentedProgressProps) {
  if (total === 0) return null;

  return (
    <div className="space-y-2">
      <div className="h-3 rounded-full overflow-hidden flex" style={{ background: 'var(--t-surface-alt)' }}>
        {segments.map((seg) => {
          const pct = (seg.value / total) * 100;
          if (pct <= 0) return null;
          return (
            <div
              key={seg.label}
              className="h-full transition-all duration-500"
              style={{ width: `${pct}%`, background: seg.color }}
              title={`${seg.label}: ${seg.value} (${pct.toFixed(1)}%)`}
            />
          );
        })}
      </div>
      {showLabels && (
        <div className="flex flex-wrap gap-3">
          {segments.map((seg) => (
            <div key={seg.label} className="flex items-center gap-1.5 text-xs">
              <div className="w-2.5 h-2.5 rounded-full" style={{ background: seg.color }} />
              <span style={{ color: 'var(--t-text-secondary)' }}>{seg.label}: {seg.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
