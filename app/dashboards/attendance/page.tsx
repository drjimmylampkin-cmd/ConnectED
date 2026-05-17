'use client';

import { useEffect, useState } from 'react';
import { Calendar, Users, AlertTriangle, Clock, TrendingDown } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TrendChart } from '@/components/dashboard/TrendChart';
import { EquityBar } from '@/components/dashboard/EquityBar';
import type { AttendanceDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: AttendanceDashboard } | { ok: false; error: string };

export default function AttendancePage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<AttendanceDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/attendance', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching attendance data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load attendance data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Average Daily Attendance" value={`${data.summary.averageDailyAttendance}%`} icon={Calendar}
          variant={data.summary.averageDailyAttendance >= 95 ? 'success' : data.summary.averageDailyAttendance >= 90 ? 'warning' : 'danger'}
          trend={{ value: data.summary.adaTrend, label: 'vs last month' }} />
        <KPICard title="Chronic Absenteeism" value={`${data.summary.chronicAbsenteeismRate}%`} icon={AlertTriangle} variant="danger"
          subtitle={`${data.summary.chronicAbsentCount} students`} />
        <KPICard title="Total Tardies" value={data.summary.totalTardies.toLocaleString()} icon={Clock} variant="warning" />
        <KPICard title="Enrolled" value={data.summary.totalEnrolled.toLocaleString()} icon={Users} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Attendance Trend</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.monthlyTrend.map((m) => ({ label: m.month, value: m.rate }))}
            color="var(--accent)"
            suffix="%"
            height={120}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Attendance by Grade</h2></CardHeader>
          <CardContent>
            <EquityBar
              groups={data.byGrade.map((g) => ({ name: `Grade ${g.grade}`, value: g.rate }))}
              label="Attendance Rate"
              maxValue={100}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Absence Reasons</h2></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {data.absenceReasons.map((r) => (
                <div key={r.reason}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{r.reason}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>{r.count} ({r.pct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: 'var(--accent)' }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Day of Week Pattern</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.dayOfWeekPattern.map((d) => ({ label: d.day, value: d.rate }))}
            color="#3b82f6"
            suffix="%"
            height={100}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Chronically Absent Students</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.chronicallyAbsent.map((s) => (
            <div key={s.id} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {s.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Grade {s.gradeLevel}</div>
              </div>
              <Badge variant="danger" size="sm">{s.absences} absences ({s.rate}%)</Badge>
              <Badge variant="warning" size="sm">{s.tardies} tardies</Badge>
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="att-title">
      <div className="space-y-1">
        <h1 id="att-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Attendance Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Monitor attendance rates, chronic absenteeism, and tardy patterns</p>
      </div>
      {children}
    </section>
  );
}
