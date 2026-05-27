'use client';

import { useEffect, useState } from 'react';
import { Building2, TrendingUp, Users, AlertTriangle, GraduationCap, Calendar } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { TrendChart, MultiTrendChart } from '@/components/dashboard/TrendChart';
import { EquityBar } from '@/components/dashboard/EquityBar';
import type { SchoolLeaderDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: SchoolLeaderDashboard } | { ok: false; error: string };

export default function SchoolLeaderPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<SchoolLeaderDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/school-leader', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching school data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load school leader data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Proficiency Rate" value={`${data.summary.proficiencyRate}%`} icon={TrendingUp}
          variant={data.summary.proficiencyRate >= 70 ? 'success' : 'warning'}
          trend={{ value: data.summary.proficiencyTrend, label: 'vs last year' }} />
        <KPICard title="Attendance" value={`${data.summary.attendanceRate}%`} icon={Calendar}
          variant={data.summary.attendanceRate >= 95 ? 'success' : 'warning'} />
        <KPICard title="Chronic Absenteeism" value={`${data.summary.chronicAbsenteeism}%`} icon={AlertTriangle}
          variant={data.summary.chronicAbsenteeism <= 10 ? 'success' : 'danger'} />
        <KPICard title="Suspension Rate" value={`${data.summary.suspensionRate}%`} icon={Users}
          variant={data.summary.suspensionRate <= 3 ? 'success' : 'danger'} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Proficiency by Subject</h2></CardHeader>
        <CardContent>
          <EquityBar
            groups={data.proficiencyBySubject.map((s) => ({ name: s.subject, value: s.rate }))}
            label="Proficiency Rate"
            maxValue={100}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Grade Level Performance</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.gradeLevelPerformance.map((g) => (
                <div key={g.grade}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>Grade {g.grade}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>{g.proficiency}% proficient | {g.growth}th growth %ile</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{
                      width: `${g.proficiency}%`,
                      background: g.proficiency >= 70 ? '#22c55e' : g.proficiency >= 50 ? '#f59e0b' : '#ef4444',
                    }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Cohort Comparison</h2></CardHeader>
          <CardContent>
            <MultiTrendChart
              data={data.cohortComparison.map((d) => ({
                label: d.year,
                values: { proficiency: d.proficiency, growth: d.growth, attendance: Math.round(d.attendance) },
              }))}
              series={[
                { key: 'proficiency', color: '#3b82f6', label: 'Proficiency %' },
                { key: 'growth', color: '#22c55e', label: 'Growth %ile' },
                { key: 'attendance', color: '#f59e0b', label: 'Attendance %' },
              ]}
              height={140}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Equity Breakdown</h2></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                  <th className="text-left py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Group</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Proficiency</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Growth</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Attendance</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Gap</th>
                </tr>
              </thead>
              <tbody>
                {data.equityBreakdown.map((d) => (
                  <tr key={d.group} style={{ borderBottom: '1px solid var(--t-border)' }}>
                    <td className="py-2 px-3" style={{ color: 'var(--t-text)' }}>{d.group}</td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={d.proficiency >= 70 ? 'success' : d.proficiency >= 50 ? 'warning' : 'danger'} size="sm">
                        {d.proficiency}%
                      </Badge>
                    </td>
                    <td className="py-2 px-3 text-center" style={{ color: 'var(--t-text)' }}>{d.growth}th</td>
                    <td className="py-2 px-3 text-center" style={{ color: 'var(--t-text)' }}>{d.attendance}%</td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={d.gap <= 5 ? 'success' : d.gap <= 15 ? 'warning' : 'danger'} size="sm">
                        {d.gap > 0 ? `${d.gap}pp` : 'none'}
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
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Teacher Effectiveness</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.teacherEffectiveness.map((t) => (
            <div key={t.teacherId} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {t.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{t.name}</span>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{t.subject}</div>
              </div>
              <Badge variant={t.studentGrowth >= 60 ? 'success' : t.studentGrowth >= 40 ? 'warning' : 'danger'} size="sm">
                {t.studentGrowth}th growth
              </Badge>
              <Badge variant={t.rating >= 4 ? 'success' : t.rating >= 3 ? 'warning' : 'danger'} size="sm">
                {t.rating}/5
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="sl-title">
      <div className="space-y-1">
        <h1 id="sl-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>School Leader Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Monitor school-wide performance, attendance, equity, and teacher effectiveness</p>
      </div>
      {children}
    </section>
  );
}
