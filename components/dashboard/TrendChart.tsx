'use client';

interface TrendPoint {
  label: string;
  value: number;
}

interface TrendChartProps {
  data: TrendPoint[];
  title?: string;
  color?: string;
  suffix?: string;
  height?: number;
}

export function TrendChart({ data, title, color = 'var(--accent)', suffix = '', height = 120 }: TrendChartProps) {
  if (data.length === 0) return null;

  const values = data.map((d) => d.value);
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;

  return (
    <div className="space-y-2">
      {title && (
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h3>
      )}
      <div className="flex items-end gap-1" style={{ height }} role="img" aria-label={title ?? 'Trend chart'}>
        {data.map((point, i) => {
          const pct = ((point.value - min) / range) * 80 + 20;
          return (
            <div key={i} className="flex-1 flex flex-col items-center gap-1">
              <span className="text-[10px] font-medium" style={{ color }}>
                {point.value}{suffix}
              </span>
              <div
                className="w-full rounded-t transition-all duration-300"
                style={{ height: `${pct}%`, background: color, opacity: 0.8 }}
                title={`${point.label}: ${point.value}${suffix}`}
              />
              <span className="text-[9px] truncate w-full text-center" style={{ color: 'var(--t-text-muted)' }}>
                {point.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface MultiTrendChartProps {
  data: Array<{ label: string; values: Record<string, number> }>;
  series: Array<{ key: string; color: string; label: string }>;
  title?: string;
  height?: number;
}

export function MultiTrendChart({ data, series, title, height = 140 }: MultiTrendChartProps) {
  if (data.length === 0) return null;

  const allValues = data.flatMap((d) => series.map((s) => d.values[s.key] ?? 0));
  const max = Math.max(...allValues);

  return (
    <div className="space-y-2">
      {title && (
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{title}</h3>
      )}
      <div className="flex items-end gap-2" style={{ height }} role="img" aria-label={title ?? 'Multi-series trend chart'}>
        {data.map((point, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="flex items-end gap-0.5 w-full" style={{ height: '85%' }}>
              {series.map((s) => {
                const val = point.values[s.key] ?? 0;
                const pct = max > 0 ? (val / max) * 100 : 0;
                return (
                  <div
                    key={s.key}
                    className="flex-1 rounded-t transition-all duration-300"
                    style={{ height: `${pct}%`, background: s.color, minHeight: val > 0 ? 4 : 0 }}
                    title={`${point.label} — ${s.label}: ${val}`}
                  />
                );
              })}
            </div>
            <span className="text-[9px] truncate w-full text-center" style={{ color: 'var(--t-text-muted)' }}>
              {point.label}
            </span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        {series.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5 text-xs">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: s.color }} />
            <span style={{ color: 'var(--t-text-secondary)' }}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
