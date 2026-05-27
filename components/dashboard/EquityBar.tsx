'use client';

interface EquityBarProps {
  groups: Array<{ name: string; value: number; color?: string }>;
  label: string;
  maxValue?: number;
  suffix?: string;
}

const GROUP_COLORS = ['#3b82f6', '#ef4444', '#f59e0b', '#22c55e', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

export function EquityBar({ groups, label, maxValue, suffix = '%' }: EquityBarProps) {
  const max = maxValue ?? Math.max(...groups.map((g) => g.value), 1);

  return (
    <div className="space-y-2">
      <div className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
      <div className="space-y-1.5">
        {groups.map((g, i) => {
          const pct = (g.value / max) * 100;
          const color = g.color ?? GROUP_COLORS[i % GROUP_COLORS.length];
          return (
            <div key={g.name} className="flex items-center gap-2">
              <span className="text-xs w-32 truncate" style={{ color: 'var(--t-text)' }}>{g.name}</span>
              <div className="flex-1 h-5 rounded overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                <div
                  className="h-full rounded flex items-center px-1.5 transition-all duration-500"
                  style={{ width: `${Math.max(pct, 2)}%`, background: color }}
                >
                  <span className="text-[10px] font-bold text-white whitespace-nowrap">
                    {g.value}{suffix}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
