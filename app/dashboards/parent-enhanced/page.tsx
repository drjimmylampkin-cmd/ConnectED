'use client';

import { useEffect, useState } from 'react';
import { Heart, BookOpen, Calendar, MessageSquare, Clock, CheckCircle2 } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { ParentDashboardEnhanced } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: ParentDashboardEnhanced } | { ok: false; error: string };

export default function ParentEnhancedPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<ParentDashboardEnhanced | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/parent-enhanced', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching parent dashboard" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load parent dashboard" icon="alert" /></Shell>;

  return (
    <Shell>
      <Card>
        <CardContent>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-full flex items-center justify-center text-lg font-bold"
              style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
              {data.student.firstName.charAt(0)}{data.student.lastName.charAt(0)}
            </div>
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>
                {data.student.firstName} {data.student.lastName}
              </h2>
              <div className="flex gap-2 mt-0.5">
                <Badge variant="info">Grade {data.student.gradeLevel}</Badge>
                <Badge variant="primary">{data.student.school}</Badge>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Overall Grade" value={data.summary.overallGrade} icon={BookOpen}
          variant={data.summary.overallGrade >= 80 ? 'success' : data.summary.overallGrade >= 70 ? 'warning' : 'danger'} />
        <KPICard title="Attendance" value={`${data.summary.attendanceRate}%`} icon={Calendar}
          variant={data.summary.attendanceRate >= 95 ? 'success' : 'warning'} />
        <KPICard title="Missing Work" value={data.summary.missingAssignments} icon={Clock}
          variant={data.summary.missingAssignments === 0 ? 'success' : 'danger'} />
        <KPICard title="Unread Messages" value={data.summary.unreadMessages} icon={MessageSquare} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Current Grades</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.grades.map((g) => (
            <div key={g.courseId} className="px-5 py-3 flex items-center justify-between">
              <div>
                <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{g.courseTitle}</span>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{g.teacherName}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold" style={{
                  color: g.grade >= 80 ? 'var(--sem-success-text)' : g.grade >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)',
                }}>
                  {g.grade}%
                </span>
                <Badge variant={g.grade >= 80 ? 'success' : g.grade >= 70 ? 'warning' : 'danger'} size="sm">{g.letterGrade}</Badge>
                {g.missing > 0 && <Badge variant="danger" size="sm">{g.missing} missing</Badge>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Grade Trend</h2></CardHeader>
        <CardContent>
          <TrendChart
            data={data.gradeTrend.map((d) => ({ label: d.period, value: d.avgGrade }))}
            color="var(--accent)"
            suffix="%"
            height={100}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Upcoming Assignments</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.upcomingAssignments.map((a, i) => (
            <div key={i} className="px-5 py-3 flex items-center gap-3">
              <CheckCircle2 className="w-4 h-4 shrink-0" style={{
                color: a.status === 'submitted' ? '#22c55e' : a.status === 'overdue' ? '#ef4444' : 'var(--t-text-muted)',
              }} />
              <div className="flex-1 min-w-0">
                <span className="text-sm" style={{ color: 'var(--t-text)' }}>{a.title}</span>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{a.course} | Due: {a.dueDate}</div>
              </div>
              <Badge variant={a.status === 'overdue' ? 'danger' : a.status === 'submitted' ? 'success' : 'default'} size="sm">
                {a.status}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      {data.teacherMessages.length > 0 && (
        <Card>
          <CardHeader><h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <MessageSquare className="w-4 h-4" /> Teacher Messages
          </h2></CardHeader>
          <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
            {data.teacherMessages.map((m, i) => (
              <div key={i} className="px-5 py-3">
                <div className="flex justify-between">
                  <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{m.subject}</span>
                  <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{m.date}</span>
                </div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>From: {m.from}</div>
                <p className="text-sm mt-1" style={{ color: 'var(--t-text)' }}>{m.preview}</p>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Helpful Tips</h2></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {data.tips.map((tip, i) => (
              <div key={i} className="flex items-start gap-2">
                <Heart className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--accent)' }} />
                <p className="text-sm" style={{ color: 'var(--t-text)' }}>{tip}</p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="pe-title">
      <div className="space-y-1">
        <h1 id="pe-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Parent Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Stay informed about your child&apos;s grades, attendance, assignments, and teacher communications</p>
      </div>
      {children}
    </section>
  );
}
