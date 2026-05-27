'use client';

import { AlertTriangle, AlertCircle, AlertOctagon, CheckCircle2 } from 'lucide-react';

interface RiskTierSummaryProps {
  critical: number;
  high: number;
  medium: number;
  low: number;
  total: number;
}

export function RiskTierSummary({ critical, high, medium, low, total }: RiskTierSummaryProps) {
  const tiers = [
    { label: 'Critical', value: critical, color: '#dc2626', bgColor: '#dc262620', icon: AlertOctagon },
    { label: 'High', value: high, color: '#ef4444', bgColor: '#ef444420', icon: AlertTriangle },
    { label: 'Medium', value: medium, color: '#f59e0b', bgColor: '#f59e0b20', icon: AlertCircle },
    { label: 'Low', value: low, color: '#22c55e', bgColor: '#22c55e20', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        {tiers.map((tier) => {
          const Icon = tier.icon;
          const pct = total > 0 ? ((tier.value / total) * 100).toFixed(1) : '0';
          return (
            <div
              key={tier.label}
              className="rounded-lg p-3 text-center"
              style={{ background: tier.bgColor, border: `1px solid ${tier.color}30` }}
            >
              <Icon className="w-4 h-4 mx-auto mb-1" style={{ color: tier.color }} aria-hidden />
              <div className="text-lg font-bold" style={{ color: tier.color }}>{tier.value}</div>
              <div className="text-[10px] font-medium" style={{ color: tier.color }}>{tier.label}</div>
              <div className="text-[9px]" style={{ color: 'var(--t-text-muted)' }}>{pct}%</div>
            </div>
          );
        })}
      </div>
      <div className="h-2.5 rounded-full overflow-hidden flex" style={{ background: 'var(--t-surface-alt)' }}>
        {tiers.map((tier) => {
          const pct = total > 0 ? (tier.value / total) * 100 : 0;
          return pct > 0 ? (
            <div key={tier.label} className="h-full" style={{ width: `${pct}%`, background: tier.color }} />
          ) : null;
        })}
      </div>
    </div>
  );
}
