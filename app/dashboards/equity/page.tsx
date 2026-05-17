'use client';

import { useEffect, useState } from 'react';
import { Scale, Users, BookOpen, BarChart3 } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EquityBar } from '@/components/dashboard/EquityBar';
import { MultiTrendChart } from '@/components/dashboard/TrendChart';
import type { EquityDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: EquityDashboard } | { ok: false; error: string };

export default function EquityPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<EquityDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/equity', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching equity data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load equity data" icon="alert" /></Shell>;

  return (
    <Shell>
      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Demographic Filters</h2></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.filters.map((f) => (
              <div key={f.category}>
                <div className="text-xs font-medium mb-1.5" style={{ color: 'var(--t-text-secondary)' }}>{f.category}</div>
                <div className="flex flex-wrap gap-1.5">
                  {f.groups.map((g) => (
                    <Badge key={g.name} variant="info" size="sm">{g.name} ({g.count.toLocaleString()})</Badge>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Achievement Gaps by Subject</h2></CardHeader>
        <CardContent>
          <div className="space-y-6">
            {data.achievementGaps.map((subject) => (
              <EquityBar
                key={subject.subject}
                groups={subject.groups.map((g) => ({ name: g.name, value: g.proficiency }))}
                label={`${subject.subject} Proficiency %`}
                maxValue={100}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Discipline Disproportionality</h2></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                    <th className="text-left py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Group</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Enrollment</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Discipline</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Ratio</th>
                  </tr>
                </thead>
                <tbody>
                  {data.disciplineDisproportionality.map((d) => (
                    <tr key={d.group} style={{ borderBottom: '1px solid var(--t-border)' }}>
                      <td className="py-2 px-2 text-sm" style={{ color: 'var(--t-text)' }}>{d.group}</td>
                      <td className="py-2 px-2 text-center" style={{ color: 'var(--t-text)' }}>{d.enrollmentPct}%</td>
                      <td className="py-2 px-2 text-center" style={{ color: 'var(--t-text)' }}>{d.disciplinePct}%</td>
                      <td className="py-2 px-2 text-center">
                        <Badge variant={d.ratio > 1.3 ? 'danger' : d.ratio < 0.8 ? 'success' : 'default'} size="sm">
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
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Access to Advanced Coursework</h2></CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                    <th className="text-left py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Group</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Enrollment</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>AP/Honors</th>
                    <th className="text-center py-2 px-2" style={{ color: 'var(--t-text-secondary)' }}>Gap</th>
                  </tr>
                </thead>
                <tbody>
                  {data.advancedCoursework.map((d) => (
                    <tr key={d.group} style={{ borderBottom: '1px solid var(--t-border)' }}>
                      <td className="py-2 px-2 text-sm" style={{ color: 'var(--t-text)' }}>{d.group}</td>
                      <td className="py-2 px-2 text-center" style={{ color: 'var(--t-text)' }}>{d.enrollmentPct}%</td>
                      <td className="py-2 px-2 text-center" style={{ color: 'var(--t-text)' }}>{d.apEnrollmentPct}%</td>
                      <td className="py-2 px-2 text-center">
                        <Badge variant={d.gap < -10 ? 'danger' : d.gap > 10 ? 'success' : 'default'} size="sm">
                          {d.gap > 0 ? '+' : ''}{d.gap.toFixed(1)}pp
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Attendance by Group</h2></CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                  <th className="text-left py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Group</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Attendance Rate</th>
                  <th className="text-center py-2 px-3" style={{ color: 'var(--t-text-secondary)' }}>Chronic Absenteeism</th>
                </tr>
              </thead>
              <tbody>
                {data.attendanceByGroup.map((g) => (
                  <tr key={g.group} style={{ borderBottom: '1px solid var(--t-border)' }}>
                    <td className="py-2 px-3" style={{ color: 'var(--t-text)' }}>{g.group}</td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={g.rate >= 93 ? 'success' : g.rate >= 90 ? 'warning' : 'danger'} size="sm">{g.rate}%</Badge>
                    </td>
                    <td className="py-2 px-3 text-center">
                      <Badge variant={g.chronicAbsenteeism <= 10 ? 'success' : g.chronicAbsenteeism <= 15 ? 'warning' : 'danger'} size="sm">
                        {g.chronicAbsenteeism}%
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
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Proficiency Trend by Group</h2></CardHeader>
        <CardContent>
          <MultiTrendChart
            data={data.trendByGroup.map((d) => ({ label: d.period, values: d.groups }))}
            series={[
              { key: 'Black', color: '#3b82f6', label: 'Black' },
              { key: 'Hispanic', color: '#f59e0b', label: 'Hispanic' },
              { key: 'White', color: '#22c55e', label: 'White' },
              { key: 'Asian', color: '#8b5cf6', label: 'Asian' },
            ]}
            height={160}
          />
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="eq-title">
      <div className="space-y-1">
        <h1 id="eq-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Equity Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Analyze disparities in achievement, discipline, and access across demographic groups</p>
      </div>
      {children}
    </section>
  );
}
