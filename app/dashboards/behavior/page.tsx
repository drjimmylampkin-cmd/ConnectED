'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Award, TrendingDown, MapPin } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TrendChart, MultiTrendChart } from '@/components/dashboard/TrendChart';
import { EquityBar } from '@/components/dashboard/EquityBar';
import type { BehaviorDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: BehaviorDashboard } | { ok: false; error: string };

export default function BehaviorPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<BehaviorDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/behavior', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching behavior data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load behavior data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Total Referrals" value={data.summary.totalReferrals} icon={AlertTriangle} variant="warning"
          trend={{ value: data.summary.trend, label: 'vs last period' }} />
        <KPICard title="Suspensions" value={data.summary.totalSuspensions} icon={TrendingDown} variant="danger" />
        <KPICard title="Positive Points" value={data.summary.positivePoints.toLocaleString()} icon={Award} variant="success" />
        <KPICard title="Top Location" value={data.incidentsByLocation[0]?.location ?? '—'} icon={MapPin}
          subtitle={`${data.incidentsByLocation[0]?.count ?? 0} incidents`} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Incidents by Type</h2></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.incidentsByType.map((t) => (
                <div key={t.type}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{t.type}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>{t.count} ({t.pct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{ width: `${t.pct}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Incidents by Location</h2></CardHeader>
          <CardContent>
            <EquityBar
              groups={data.incidentsByLocation.map((l) => ({ name: l.location, value: l.count }))}
              label="Incident Count"
              suffix=""
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Monthly Trend</h2></CardHeader>
        <CardContent>
          <MultiTrendChart
            data={data.incidentsByMonth.map((m) => ({ label: m.month, values: { referrals: m.referrals, suspensions: m.suspensions, positive: Math.round(m.positiveEvents / 100) } }))}
            series={[
              { key: 'referrals', color: '#f59e0b', label: 'Referrals' },
              { key: 'suspensions', color: '#ef4444', label: 'Suspensions' },
              { key: 'positive', color: '#22c55e', label: 'Positive (÷100)' },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Disproportionality Analysis</h2></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                  <th className="text-left py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Group</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Enrollment %</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Discipline %</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Ratio</th>
                </tr>
              </thead>
              <tbody>
                {data.disproportionality.map((d) => (
                  <tr key={d.group} style={{ borderBottom: '1px solid var(--t-border)' }}>
                    <td className="py-2 px-3" style={{ color: 'var(--t-text)' }}>{d.group}</td>
                    <td className="py-2 px-3 text-center" style={{ color: 'var(--t-text)' }}>{d.populationPct}%</td>
                    <td className="py-2 px-3 text-center" style={{ color: 'var(--t-text)' }}>{d.incidentRate}%</td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={d.ratio > 1.2 ? 'danger' : d.ratio < 0.8 ? 'success' : 'default'} size="sm">
                        {d.ratio.toFixed(2)}x
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Students with Most Incidents</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.topStudents.map((s) => (
            <div key={s.id} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {s.name.charAt(0)}
              </div>
              <div className="flex-1">
                <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</span>
              </div>
              <Badge variant="warning" size="sm">{s.incidents} referrals</Badge>
              {s.suspensionDays > 0 && <Badge variant="danger" size="sm">{s.suspensionDays}d suspended</Badge>}
              <Badge variant="success" size="sm">{s.positivePoints} pts</Badge>
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="beh-title">
      <div className="space-y-1">
        <h1 id="beh-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Behavior Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track discipline incidents, positive behavior, and school climate indicators</p>
      </div>
      {children}
    </section>
  );
}
