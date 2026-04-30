'use client';

import { ShieldAlert, Bot, AlertTriangle, CheckCircle } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

interface IntegrityAlert {
  type: 'ai_detection' | 'plagiarism';
  studentName: string;
  courseTitle: string;
  score: number;
  riskLevel: string;
  createdAt: string;
}

interface IntegrityMetricsProps {
  alerts: IntegrityAlert[];
  summary?: {
    aiTotal: number;
    plagiarismTotal: number;
    highRisk: number;
  };
}

const RISK_VARIANT: Record<string, 'danger' | 'warning' | 'success' | 'default'> = {
  critical: 'danger',
  high: 'danger',
  medium: 'warning',
  low: 'success',
};

export function IntegrityMetrics({ alerts, summary }: IntegrityMetricsProps) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <ShieldAlert className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
            Academic Integrity Alerts
          </h2>
          {summary && (
            <div className="flex gap-3 text-xs" style={{ color: 'var(--t-text-muted)' }}>
              <span className="flex items-center gap-1">
                <Bot className="w-3 h-3" aria-hidden="true" />
                {summary.aiTotal} AI flags
              </span>
              <span className="flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                {summary.plagiarismTotal} plagiarism
              </span>
            </div>
          )}
        </div>
        <p className="text-xs mt-1" style={{ color: 'var(--t-text-muted)' }}>
          All scores are probabilistic estimates, not definitive verdicts. Review each case individually.
        </p>
      </CardHeader>

      {alerts.length === 0 ? (
        <CardContent>
          <div className="flex items-center gap-2 py-4 text-sm" style={{ color: 'var(--sem-success-text)' }}>
            <CheckCircle className="w-4 h-4" aria-hidden="true" />
            No integrity flags in the current period.
          </div>
        </CardContent>
      ) : (
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list">
          {alerts.slice(0, 8).map((alert, i) => (
            <div
              key={i}
              className="flex items-start justify-between px-5 py-3 gap-3"
              role="listitem"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                  style={{ background: alert.type === 'ai_detection' ? 'var(--accent-light)' : '#fef3c7' }}
                >
                  {alert.type === 'ai_detection'
                    ? <Bot className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    : <AlertTriangle className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
                  }
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                    {alert.type === 'ai_detection' ? 'AI Detection' : 'Plagiarism'}: {alert.studentName}
                  </div>
                  <div className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>
                    {alert.courseTitle} · Score: {alert.score.toFixed(1)}%
                  </div>
                  <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                    {new Date(alert.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
              <Badge variant={RISK_VARIANT[alert.riskLevel] ?? 'default'} className="shrink-0">
                {alert.riskLevel}
              </Badge>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
