'use client';

import { useEffect, useState } from 'react';
import { User, BookOpen, Calendar, AlertTriangle, TrendingUp, Target, MessageSquare, Shield } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { StudentProfileDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: StudentProfileDashboard } | { ok: false; error: string };

export default function StudentProfilePage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<StudentProfileDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/student-profile', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching student profile" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load student profile" icon="alert" /></Shell>;

  const riskVariant = (level: string): 'danger' | 'warning' | 'success' | 'default' => {
    if (level === 'high' || level === 'critical') return 'danger';
    if (level === 'medium') return 'warning';
    if (level === 'low') return 'success';
    return 'default';
  };

  return (
    <Shell>
      <Card>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
              {data.student.firstName.charAt(0)}{data.student.lastName.charAt(0)}
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>
                {data.student.firstName} {data.student.lastName}
              </h2>
              <div className="flex gap-2 mt-1">
                <Badge variant="info">Grade {data.student.gradeLevel}</Badge>
                {data.student.gpa && <Badge variant="primary">GPA: {data.student.gpa.toFixed(2)}</Badge>}
                <Badge variant="default">Class of {data.student.graduationYear}</Badge>
                {data.student.iepStatus && <Badge variant="purple">IEP</Badge>}
                {data.student.ellStatus && <Badge variant="warning">ELL</Badge>}
                {data.student.section504 && <Badge variant="info">504</Badge>}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <KPICard title="Overall Risk" value={data.riskIndicators.overall} icon={Shield}
          variant={riskVariant(data.riskIndicators.overall)} size="sm" />
        <KPICard title="Attendance" value={`${data.attendanceRate}%`} icon={Calendar}
          variant={data.attendanceRate >= 95 ? 'success' : data.attendanceRate >= 90 ? 'warning' : 'danger'} size="sm" />
        <KPICard title="Grades Risk" value={data.riskIndicators.grades} icon={BookOpen}
          variant={riskVariant(data.riskIndicators.grades)} size="sm" />
        <KPICard title="Behavior" value={data.riskIndicators.behavior} icon={AlertTriangle}
          variant={riskVariant(data.riskIndicators.behavior)} size="sm" />
        <KPICard title="Engagement" value={data.riskIndicators.engagement} icon={Target}
          variant={riskVariant(data.riskIndicators.engagement)} size="sm" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Course Grades</h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.courseGrades.map((c) => (
              <div key={c.courseId} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{c.courseTitle}</span>
                  <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{c.credits} credit(s)</div>
                </div>
                <div className="flex items-center gap-2">
                  {c.grade != null && (
                    <span className="text-sm font-bold" style={{ color: c.grade >= 70 ? 'var(--sem-success-text)' : 'var(--sem-danger-text)' }}>
                      {c.grade}%
                    </span>
                  )}
                  {c.letterGrade && <Badge variant={c.grade != null && c.grade >= 70 ? 'success' : 'danger'} size="sm">{c.letterGrade}</Badge>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>State Assessments</h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.stateAssessments.map((a, i) => (
              <div key={i} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{a.subject}</span>
                  <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{a.date}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold" style={{ color: 'var(--t-text)' }}>{a.score}</span>
                  <Badge variant={a.level === 'Advanced' ? 'success' : a.level === 'Proficient' ? 'primary' : 'warning'} size="sm">
                    {a.level}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Reading Growth</h2></CardHeader>
          <CardContent>
            <TrendChart
              data={data.readingGrowth.map((d) => ({ label: d.period, value: d.score }))}
              color="#3b82f6"
              height={100}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Math Growth</h2></CardHeader>
          <CardContent>
            <TrendChart
              data={data.mathGrowth.map((d) => ({ label: d.period, value: d.score }))}
              color="#22c55e"
              height={100}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Attendance History</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.attendanceHistory.map((d) => ({ label: d.month, value: d.rate }))}
            color="var(--accent)"
            suffix="%"
            height={100}
          />
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Intervention History</h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.interventionHistory.map((intv, i) => (
              <div key={i} className="px-5 py-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{intv.name}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={intv.tier === 3 ? 'danger' : intv.tier === 2 ? 'warning' : 'success'} size="sm">Tier {intv.tier}</Badge>
                    <Badge variant={intv.status === 'active' ? 'info' : 'default'} size="sm">{intv.status}</Badge>
                  </div>
                </div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  {intv.area} | {intv.startDate} — {intv.endDate ?? 'ongoing'}
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                  <div className="h-full rounded-full" style={{ width: `${intv.progress}%`, background: intv.progress >= 70 ? '#22c55e' : '#f59e0b' }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Goal Tracking</h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.goalTracking.map((g, i) => {
              const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
              return (
                <div key={i} className="px-5 py-3 space-y-1">
                  <div className="flex justify-between text-sm">
                    <span style={{ color: 'var(--t-text)' }}>{g.goal}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>{g.current}/{g.target} {g.unit}</span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{ width: `${Math.min(pct, 100)}%`, background: pct >= 100 ? '#22c55e' : 'var(--accent)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {data.behaviorIncidents.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Behavior Incidents</h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.behaviorIncidents.map((b, i) => (
              <div key={i} className="px-5 py-3 flex items-center gap-3">
                <div className="flex-1">
                  <span className="text-sm" style={{ color: 'var(--t-text)' }}>{b.description}</span>
                  <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{b.date}</div>
                </div>
                <Badge variant={b.severity === 'major' ? 'danger' : b.severity === 'moderate' ? 'warning' : 'default'} size="sm">
                  {b.severity}
                </Badge>
                <Badge variant="info" size="sm">{b.type}</Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      {data.communicationLog.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <MessageSquare className="w-4 h-4" /> Communication Log
          </h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.communicationLog.map((c, i) => (
              <div key={i} className="px-5 py-3">
                <div className="flex justify-between text-sm">
                  <span style={{ color: 'var(--t-text)' }}>{c.subject}</span>
                  <Badge variant="default" size="sm">{c.type}</Badge>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>From: {c.from} | {c.date}</div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {data.accommodations.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Accommodations</h2></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {data.accommodations.map((a) => <Badge key={a} variant="purple" size="sm">{a}</Badge>)}
            </div>
          </CardContent>
        </Card>
      )}
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="sp-title">
      <div className="space-y-1">
        <h1 id="sp-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Student Profile Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>360-degree view of individual student performance, risk, and interventions</p>
      </div>
      {children}
    </section>
  );
}
