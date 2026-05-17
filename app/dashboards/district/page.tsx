'use client';

import { useEffect, useState } from 'react';
import { Building2, TrendingUp, Users, GraduationCap, Scale, DollarSign } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EquityBar } from '@/components/dashboard/EquityBar';
import { MultiTrendChart } from '@/components/dashboard/TrendChart';
import type { DistrictDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: DistrictDashboard } | { ok: false; error: string };

export default function DistrictPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<DistrictDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/district', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching district data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load district data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="District Proficiency" value={`${data.summary.overallProficiency}%`} icon={TrendingUp}
          variant={data.summary.overallProficiency >= 65 ? 'success' : 'warning'}
          trend={{ value: data.summary.proficiencyTrend, label: 'vs last year' }} />
        <KPICard title="Graduation Rate" value={`${data.summary.graduationRate}%`} icon={GraduationCap}
          variant={data.summary.graduationRate >= 85 ? 'success' : 'warning'} />
        <KPICard title="Total Enrollment" value={data.summary.totalEnrollment.toLocaleString()} icon={Users} />
        <KPICard title="Schools" value={data.summary.totalSchools} icon={Building2} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>School Comparison</h2></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                <th className="text-left py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>School</th>
                <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Enrollment</th>
                <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Proficiency</th>
                <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Growth</th>
                <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Attendance</th>
                <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Graduation</th>
              </tr>
            </thead>
            <tbody>
              {data.schools.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--t-border)' }}>
                  <td className="py-2.5 px-3 font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</td>
                  <td className="py-2.5 px-3 text-center" style={{ color: 'var(--t-text)' }}>{s.enrollment.toLocaleString()}</td>
                  <td className="py-2.5 px-3 text-center">
                    <Badge variant={s.proficiency >= 70 ? 'success' : s.proficiency >= 50 ? 'warning' : 'danger'} size="sm">
                      {s.proficiency}%
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3 text-center" style={{ color: 'var(--t-text)' }}>{s.growth}th</td>
                  <td className="py-2.5 px-3 text-center">
                    <Badge variant={s.attendance >= 95 ? 'success' : s.attendance >= 90 ? 'warning' : 'danger'} size="sm">
                      {s.attendance}%
                    </Badge>
                  </td>
                  <td className="py-2.5 px-3 text-center" style={{ color: 'var(--t-text)' }}>{s.graduationRate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Equity Indicators</h2></CardHeader>
        <CardContent>
          <div className="space-y-4">
            {data.equityIndicators.map((eq) => (
              <EquityBar
                key={eq.metric}
                groups={eq.groups.map((g) => ({ name: g.name, value: g.value }))}
                label={eq.metric}
                maxValue={100}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Budget Allocation</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.budget.allocations.map((a) => (
                <div key={a.category}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{a.category}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>${(a.amount / 1_000_000).toFixed(1)}M ({a.pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{ width: `${a.pct}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 text-center">
              <span className="text-lg font-bold" style={{ color: 'var(--accent)' }}>${(data.budget.total / 1_000_000).toFixed(1)}M</span>
              <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>total budget</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Staffing</h2></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center rounded-lg p-3" style={{ background: 'var(--t-surface-alt)' }}>
                <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>{data.staffing.totalTeachers}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Teachers</div>
              </div>
              <div className="text-center rounded-lg p-3" style={{ background: 'var(--t-surface-alt)' }}>
                <div className="text-2xl font-bold" style={{ color: data.staffing.vacancies > 10 ? '#ef4444' : '#22c55e' }}>
                  {data.staffing.vacancies}
                </div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Vacancies</div>
              </div>
              <div className="text-center rounded-lg p-3" style={{ background: 'var(--t-surface-alt)' }}>
                <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{data.staffing.avgExperience} yrs</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Avg Experience</div>
              </div>
              <div className="text-center rounded-lg p-3" style={{ background: 'var(--t-surface-alt)' }}>
                <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{data.staffing.retentionRate}%</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Retention Rate</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Achievement Trend</h2></CardHeader>
        <CardContent>
          <MultiTrendChart
            data={data.achievementTrend.map((d) => ({
              label: d.year,
              values: { math: d.math, ela: d.ela, science: d.science },
            }))}
            series={[
              { key: 'math', color: '#3b82f6', label: 'Math' },
              { key: 'ela', color: '#22c55e', label: 'ELA' },
              { key: 'science', color: '#f59e0b', label: 'Science' },
            ]}
            height={140}
          />
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="dist-title">
      <div className="space-y-1">
        <h1 id="dist-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>District Executive Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Compare school performance, equity indicators, budget, and staffing across the district</p>
      </div>
      {children}
    </section>
  );
}
