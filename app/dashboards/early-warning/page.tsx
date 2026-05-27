'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Users, TrendingDown, TrendingUp, Minus, Shield, BookOpen, Calendar, ArrowRightLeft } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { RiskTierSummary } from '@/components/dashboard/RiskTierSummary';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { EarlyWarningDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: EarlyWarningDashboard } | { ok: false; error: string };

export default function EarlyWarningPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<EarlyWarningDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/early-warning', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching early warning data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in to view this dashboard" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load early warning data" icon="alert" /></Shell>;

  const trendBadge = (trend: string) => {
    if (trend === 'improving') return <Badge variant="success" size="sm"><TrendingUp className="w-3 h-3" /> Improving</Badge>;
    if (trend === 'declining') return <Badge variant="danger" size="sm"><TrendingDown className="w-3 h-3" /> Declining</Badge>;
    return <Badge variant="default" size="sm"><Minus className="w-3 h-3" /> Stable</Badge>;
  };

  const tierVariant = (tier: string): 'danger' | 'warning' | 'success' | 'default' => {
    if (tier === 'critical') return 'danger';
    if (tier === 'high') return 'danger';
    if (tier === 'medium') return 'warning';
    return 'success';
  };

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Total Students" value={data.summary.totalStudents.toLocaleString()} icon={Users} />
        <KPICard title="At-Risk Students" value={data.summary.atRisk} icon={AlertTriangle} variant="warning"
          subtitle={`${((data.summary.atRisk / data.summary.totalStudents) * 100).toFixed(1)}% of enrollment`} />
        <KPICard title="Critical Risk" value={data.summary.critical} icon={Shield} variant="danger" />
        <KPICard title="High Risk" value={data.summary.high} icon={AlertTriangle} variant="warning" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Risk Tier Distribution</h2></CardHeader>
          <CardContent>
            <RiskTierSummary critical={data.summary.critical} high={data.summary.high} medium={data.summary.medium} low={data.summary.low} total={data.summary.totalStudents} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Risk Indicators</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[
                { label: 'Attendance Below 90%', value: data.indicators.attendanceBelowThreshold, icon: Calendar, color: '#ef4444' },
                { label: 'Failing 1+ Courses', value: data.indicators.failingGrades, icon: BookOpen, color: '#f59e0b' },
                { label: 'Behavior Incidents', value: data.indicators.behaviorIncidents, icon: AlertTriangle, color: '#f97316' },
                { label: 'Credit Deficiency', value: data.indicators.creditDeficiency, icon: ArrowRightLeft, color: '#8b5cf6' },
                { label: 'High Mobility', value: data.indicators.mobilityFlag, icon: Users, color: '#6b7280' },
              ].map((ind) => {
                const Icon = ind.icon;
                return (
                  <div key={ind.label} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${ind.color}20` }}>
                      <Icon className="w-3.5 h-3.5" style={{ color: ind.color }} />
                    </div>
                    <span className="flex-1 text-sm" style={{ color: 'var(--t-text)' }}>{ind.label}</span>
                    <span className="text-sm font-bold" style={{ color: ind.color }}>{ind.value}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>At-Risk Trend</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.trendData.map((d) => ({ label: d.period, value: d.atRiskCount }))}
            title=""
            color="#ef4444"
            height={100}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Students Requiring Immediate Attention</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.students.map((s) => (
            <div key={s.id} className="px-5 py-4 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold"
                    style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                    {s.name.charAt(0)}
                  </div>
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</span>
                    <span className="text-xs ml-2" style={{ color: 'var(--t-text-muted)' }}>Grade {s.gradeLevel}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {trendBadge(s.trend)}
                  <Badge variant={tierVariant(s.riskTier)}>{s.riskTier} — {(s.compositeRiskScore * 100).toFixed(0)}%</Badge>
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {Object.entries(s.factors).map(([factor, score]) => (
                  <div key={factor} className="text-center">
                    <div className="h-1.5 rounded-full mb-1" style={{ background: 'var(--t-surface-alt)' }}>
                      <div className="h-full rounded-full" style={{
                        width: `${score * 100}%`,
                        background: score > 0.7 ? '#ef4444' : score > 0.4 ? '#f59e0b' : '#22c55e',
                      }} />
                    </div>
                    <span className="text-[10px] capitalize" style={{ color: 'var(--t-text-muted)' }}>{factor}</span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {s.recommendedInterventions.map((int) => (
                  <Badge key={int} variant="info" size="sm">{int}</Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="ew-title">
      <div className="space-y-1">
        <h1 id="ew-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Early Warning System</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Identify students at risk of failure or dropout with composite risk scoring</p>
      </div>
      {children}
    </section>
  );
}
