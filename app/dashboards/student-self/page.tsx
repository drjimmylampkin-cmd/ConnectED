'use client';

import { useEffect, useState } from 'react';
import { Target, BookOpen, Calendar, Trophy, Star, Clock } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { StudentSelfDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: StudentSelfDashboard } | { ok: false; error: string };

export default function StudentSelfPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<StudentSelfDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/student-self', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching your dashboard" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load your dashboard" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="GPA" value={data.summary.gpa.toFixed(2)} icon={Star}
          variant={data.summary.gpa >= 3.0 ? 'success' : data.summary.gpa >= 2.5 ? 'warning' : 'danger'} />
        <KPICard title="Attendance" value={`${data.summary.attendanceRate}%`} icon={Calendar}
          variant={data.summary.attendanceRate >= 95 ? 'success' : 'warning'} />
        <KPICard title="Missing Work" value={data.summary.missingAssignments} icon={Clock}
          variant={data.summary.missingAssignments === 0 ? 'success' : 'danger'} />
        <KPICard title="Goals Met" value={`${data.summary.goalsCompleted}/${data.summary.totalGoals}`} icon={Trophy}
          variant={data.summary.goalsCompleted >= data.summary.totalGoals ? 'success' : 'default'} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>My Goals</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.goals.map((g) => {
            const pct = g.target > 0 ? (g.current / g.target) * 100 : 0;
            return (
              <div key={g.id} className="px-5 py-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{g.title}</span>
                  <Badge variant={g.status === 'completed' ? 'success' : g.status === 'in_progress' ? 'info' : 'default'} size="sm">
                    {g.status.replace('_', ' ')}
                  </Badge>
                </div>
                <div className="flex justify-between text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  <span>{g.current} / {g.target} {g.unit}</span>
                  <span>{Math.min(pct, 100).toFixed(0)}%</span>
                </div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                  <div className="h-full rounded-full transition-all duration-500" style={{
                    width: `${Math.min(pct, 100)}%`,
                    background: pct >= 100 ? '#22c55e' : pct >= 50 ? 'var(--accent)' : '#f59e0b',
                  }} />
                </div>
                {g.deadline && (
                  <div className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>Deadline: {g.deadline}</div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>GPA Trend</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.gpaTrend.map((d) => ({ label: d.period, value: d.gpa }))}
            color="var(--accent)"
            height={100}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>My Courses</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.courses.map((c) => (
            <div key={c.courseId} className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{c.title}</span>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{c.teacher}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold" style={{
                  color: c.grade >= 80 ? 'var(--sem-success-text)' : c.grade >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)',
                }}>
                  {c.grade}%
                </span>
                <Badge variant={c.grade >= 80 ? 'success' : c.grade >= 70 ? 'warning' : 'danger'} size="sm">{c.letterGrade}</Badge>
                {c.missingWork > 0 && <Badge variant="danger" size="sm">{c.missingWork} missing</Badge>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {data.achievements.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Trophy className="w-4 h-4" style={{ color: '#f59e0b' }} /> Achievements
          </h2></CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {data.achievements.map((a) => (
                <div key={a.id} className="flex items-center gap-2 rounded-lg px-3 py-2" style={{ background: 'var(--t-surface-alt)' }}>
                  <span className="text-lg">{a.icon}</span>
                  <div>
                    <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{a.title}</div>
                    <div className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{a.earnedDate}</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Upcoming Deadlines</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.upcomingDeadlines.map((d, i) => (
            <div key={i} className="px-5 py-3 flex items-center gap-3">
              <Clock className="w-4 h-4 shrink-0" style={{ color: 'var(--t-text-muted)' }} />
              <div className="flex-1">
                <span className="text-sm" style={{ color: 'var(--t-text)' }}>{d.title}</span>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{d.course}</div>
              </div>
              <Badge variant={d.daysRemaining <= 1 ? 'danger' : d.daysRemaining <= 3 ? 'warning' : 'default'} size="sm">
                {d.daysRemaining === 0 ? 'Today' : d.daysRemaining === 1 ? 'Tomorrow' : `${d.daysRemaining} days`}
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
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="ss-title">
      <div className="space-y-1">
        <h1 id="ss-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>My Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track your goals, grades, attendance, and achievements</p>
      </div>
      {children}
    </section>
  );
}
