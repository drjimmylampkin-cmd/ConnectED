'use client';

import type { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface KPICardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  iconColor?: string;
  trend?: { value: number; label: string };
  variant?: 'default' | 'warning' | 'danger' | 'success';
  size?: 'sm' | 'md';
}

const VARIANT_COLORS: Record<NonNullable<KPICardProps['variant']>, string> = {
  default: 'var(--accent)',
  success: 'var(--sem-success-text)',
  warning: 'var(--sem-warning-text)',
  danger: 'var(--sem-danger-text)',
};

export function KPICard({
  title, value, subtitle, icon: Icon, iconColor, trend, variant = 'default', size = 'md',
}: KPICardProps) {
  const color = iconColor ?? VARIANT_COLORS[variant];
  const isSmall = size === 'sm';

  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-2"
      style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
    >
      <div className="flex items-center justify-between">
        <span className={`${isSmall ? 'text-xs' : 'text-sm'} font-medium`} style={{ color: 'var(--t-text-secondary)' }}>
          {title}
        </span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${color}20` }}>
          <Icon className="w-4 h-4" style={{ color }} aria-hidden="true" />
        </div>
      </div>

      <div className={isSmall ? 'text-xl font-bold' : 'text-2xl font-bold'} style={{ color: 'var(--t-text)' }}>
        {value}
      </div>

      {(subtitle || trend) && (
        <div className="flex items-center justify-between">
          {subtitle && (
            <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{subtitle}</span>
          )}
          {trend && <TrendBadge value={trend.value} label={trend.label} />}
        </div>
      )}
    </div>
  );
}

function TrendBadge({ value, label }: { value: number; label: string }) {
  const isPositive = value > 0;
  const isNeutral = value === 0;
  const Icon = isNeutral ? Minus : isPositive ? TrendingUp : TrendingDown;
  const color = isNeutral ? 'var(--t-text-muted)' : isPositive ? 'var(--sem-success-text)' : 'var(--sem-danger-text)';

  return (
    <div className="flex items-center gap-1 text-xs" style={{ color }}>
      <Icon className="w-3 h-3" aria-hidden="true" />
      <span>{Math.abs(value)}% {label}</span>
    </div>
  );
}
