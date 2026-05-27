'use client';

import { useEffect, useState } from 'react';
import { BookOpen, Users, AlertTriangle, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { GradeDistributionChart } from '@/components/dashboard/GradeDistributionChart';
import { MasteryHeatMap } from '@/components/dashboard/MasteryHeatMap';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { TrendChart } from '@/components/dashboard/TrendChart';
import type { TeacherClassroomDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: TeacherClassroomDashboard } | { ok: false; error: string };

export default function TeacherClassroomPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<TeacherClassroomDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/teacher-classroom', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching classroom data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load classroom data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Average Grade" value={`${data.summary.avgGrade}%`} icon={BookOpen}
          variant={data.summary.avgGrade >= 80 ? 'success' : data.summary.avgGrade >= 70 ? 'warning' : 'danger'}
          trend={{ value: data.summary.gradeTrend, label: 'this quarter' }} />
        <KPICard title="Completion Rate" value={`${data.summary.completionRate}%`} icon={CheckCircle2}
          variant={data.summary.completionRate >= 90 ? 'success' : 'warning'} />
        <KPICard title="At-Risk Students" value={data.summary.atRiskCount} icon={AlertTriangle} variant="warning" />
        <KPICard title="Attendance" value={`${data.summary.attendanceRate}%`} icon={Users}
          variant={data.summary.attendanceRate >= 95 ? 'success' : 'warning'} />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Grade Distribution</h2></CardHeader>
          <CardContent>
            <GradeDistributionChart distribution={data.gradeDistribution} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Assignment Trend</h2></CardHeader>
          <CardContent>
            <TrendChart
              data={data.assignmentTrend.map((d) => ({ label: d.week, value: d.avgScore }))}
              color="var(--accent)"
              suffix="%"
              height={120}
            />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Standards Mastery</h2></CardHeader>
        <CardContent>
          <MasteryHeatMap
            students={data.standardsMastery.heatMapData}
            standards={data.standardsMastery.standards.map((s) => s.code)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Missing Work</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.missingWork.map((mw) => (
            <div key={mw.studentId} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {mw.studentName.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{mw.studentName}</span>
              </div>
              <Badge variant="danger" size="sm">{mw.missingCount} missing</Badge>
              <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                {mw.assignments.slice(0, 2).join(', ')}{mw.assignments.length > 2 ? ` +${mw.assignments.length - 2}` : ''}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Student Roster</h2></CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                <th className="text-left py-2 px-4" style={{ color: 'var(--t-text-secondary)' }}>Student</th>
                <th className="text-center py-2 px-4" style={{ color: 'var(--t-text-secondary)' }}>Grade</th>
                <th className="text-center py-2 px-4" style={{ color: 'var(--t-text-secondary)' }}>Attendance</th>
                <th className="text-center py-2 px-4" style={{ color: 'var(--t-text-secondary)' }}>Missing</th>
                <th className="text-center py-2 px-4" style={{ color: 'var(--t-text-secondary)' }}>Risk</th>
              </tr>
            </thead>
            <tbody>
              {data.students.map((s) => (
                <tr key={s.id} style={{ borderBottom: '1px solid var(--t-border)' }}>
                  <td className="py-2.5 px-4" style={{ color: 'var(--t-text)' }}>{s.name}</td>
                  <td className="py-2.5 px-4 text-center">
                    <Badge variant={s.grade >= 80 ? 'success' : s.grade >= 70 ? 'warning' : 'danger'} size="sm">{s.grade}%</Badge>
                  </td>
                  <td className="py-2.5 px-4 text-center" style={{ color: 'var(--t-text)' }}>{s.attendance}%</td>
                  <td className="py-2.5 px-4 text-center">
                    {s.missingAssignments > 0 ? <Badge variant="danger" size="sm">{s.missingAssignments}</Badge> : <span style={{ color: 'var(--t-text-muted)' }}>0</span>}
                  </td>
                  <td className="py-2.5 px-4 text-center">
                    <Badge variant={s.riskLevel === 'high' ? 'danger' : s.riskLevel === 'medium' ? 'warning' : 'success'} size="sm">
                      {s.riskLevel}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="tc-title">
      <div className="space-y-1">
        <h1 id="tc-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Teacher Classroom Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Monitor class-wide performance, standards mastery, and student progress</p>
      </div>
      {children}
    </section>
  );
}
