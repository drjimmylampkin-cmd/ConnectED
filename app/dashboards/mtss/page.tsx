'use client';

import { useEffect, useState } from 'react';
import { Layers, Users, TrendingUp, ArrowUpDown, Target } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { MTSSDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: MTSSDashboard } | { ok: false; error: string };

export default function MTSSPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<MTSSDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/mtss', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching MTSS data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load MTSS data" icon="alert" /></Shell>;

  const tierColor = (tier: number) => tier === 3 ? '#ef4444' : tier === 2 ? '#f59e0b' : '#22c55e';

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Tier 1 (Universal)" value={data.tierSummary.tier1} icon={Users} variant="success"
          subtitle={`${((data.tierSummary.tier1 / data.tierSummary.total) * 100).toFixed(0)}% of students`} />
        <KPICard title="Tier 2 (Targeted)" value={data.tierSummary.tier2} icon={Layers} variant="warning"
          subtitle={`${((data.tierSummary.tier2 / data.tierSummary.total) * 100).toFixed(0)}% of students`} />
        <KPICard title="Tier 3 (Intensive)" value={data.tierSummary.tier3} icon={Target} variant="danger"
          subtitle={`${((data.tierSummary.tier3 / data.tierSummary.total) * 100).toFixed(0)}% of students`} />
        <KPICard title="Total Enrolled" value={data.tierSummary.total.toLocaleString()} icon={Users} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Tier Distribution</h2></CardHeader>
        <CardContent>
          <SegmentedProgress
            segments={[
              { label: 'Tier 1', value: data.tierSummary.tier1, color: '#22c55e' },
              { label: 'Tier 2', value: data.tierSummary.tier2, color: '#f59e0b' },
              { label: 'Tier 3', value: data.tierSummary.tier3, color: '#ef4444' },
            ]}
            total={data.tierSummary.total}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Interventions by Area</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.areaBreakdown.map((area) => (
                <div key={area.area}>
                  <div className="flex justify-between text-sm mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{area.area}</span>
                    <span style={{ color: 'var(--t-text-muted)' }}>{area.tier2 + area.tier3} students</span>
                  </div>
                  <SegmentedProgress
                    segments={[
                      { label: 'Tier 2', value: area.tier2, color: '#f59e0b' },
                      { label: 'Tier 3', value: area.tier3, color: '#ef4444' },
                    ]}
                    total={area.tier2 + area.tier3}
                    showLabels={false}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Tier Movement Summary</h2></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {[
                { label: 'Moved Up (escalated)', value: data.movementSummary.movedUp, color: '#ef4444', icon: '↑' },
                { label: 'Moved Down (improved)', value: data.movementSummary.movedDown, color: '#22c55e', icon: '↓' },
                { label: 'Exited Intervention', value: data.movementSummary.exited, color: '#3b82f6', icon: '✓' },
                { label: 'Maintained', value: data.movementSummary.maintained, color: '#6b7280', icon: '—' },
              ].map((item) => (
                <div key={item.label} className="rounded-lg p-3 text-center" style={{ background: `${item.color}10`, border: `1px solid ${item.color}30` }}>
                  <div className="text-2xl font-bold" style={{ color: item.color }}>{item.value}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{item.label}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Active Interventions</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.interventions.map((intv) => (
            <div key={intv.id} className="px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{intv.studentName}</span>
                  <span className="text-xs ml-2" style={{ color: 'var(--t-text-muted)' }}>Week {intv.weeksActive}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={intv.tier === 3 ? 'danger' : 'warning'} size="sm">Tier {intv.tier}</Badge>
                  <Badge variant="info" size="sm">{intv.area}</Badge>
                </div>
              </div>

              <div className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{intv.interventionName}</div>

              <div className="grid grid-cols-4 gap-4 text-center text-xs">
                <div>
                  <div className="font-bold" style={{ color: 'var(--t-text)' }}>{intv.baselineScore}</div>
                  <div style={{ color: 'var(--t-text-muted)' }}>Baseline</div>
                </div>
                <div>
                  <div className="font-bold" style={{ color: 'var(--accent)' }}>{intv.currentScore}</div>
                  <div style={{ color: 'var(--t-text-muted)' }}>Current</div>
                </div>
                <div>
                  <div className="font-bold" style={{ color: 'var(--t-text)' }}>{intv.targetScore}</div>
                  <div style={{ color: 'var(--t-text-muted)' }}>Target</div>
                </div>
                <div>
                  <div className="font-bold" style={{ color: intv.goalAttainment >= 70 ? '#22c55e' : intv.goalAttainment >= 50 ? '#f59e0b' : '#ef4444' }}>
                    {intv.goalAttainment}%
                  </div>
                  <div style={{ color: 'var(--t-text-muted)' }}>Goal %</div>
                </div>
              </div>

              <TrendChart
                data={intv.progressData.map((d) => ({ label: d.date, value: d.score }))}
                color={tierColor(intv.tier)}
                height={60}
              />
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="mtss-title">
      <div className="space-y-1">
        <h1 id="mtss-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>MTSS / RTI Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track Multi-Tiered System of Supports and Response to Intervention progress</p>
      </div>
      {children}
    </section>
  );
}
