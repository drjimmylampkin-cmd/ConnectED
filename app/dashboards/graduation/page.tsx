'use client';

import { useEffect, useState } from 'react';
import { GraduationCap, CheckCircle2, AlertTriangle, XCircle, FileText } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { GradeDistributionChart } from '@/components/dashboard/GradeDistributionChart';
import type { GraduationReadinessDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: GraduationReadinessDashboard } | { ok: false; error: string };

export default function GraduationPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<GraduationReadinessDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/graduation', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching graduation data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load graduation data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="On Track" value={data.summary.onTrack} icon={CheckCircle2} variant="success"
          subtitle={`${((data.summary.onTrack / data.summary.totalSeniors) * 100).toFixed(0)}% of seniors`} />
        <KPICard title="At Risk" value={data.summary.atRisk} icon={AlertTriangle} variant="warning" />
        <KPICard title="Off Track" value={data.summary.offTrack} icon={XCircle} variant="danger" />
        <KPICard title="Total Seniors" value={data.summary.totalSeniors} icon={GraduationCap} />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Graduation Requirements Progress</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.requirements.map((req) => (
            <div key={req.name} className="px-5 py-3 space-y-2">
              <div className="flex justify-between text-sm">
                <span style={{ color: 'var(--t-text)' }}>{req.name}</span>
                <span style={{ color: 'var(--t-text-secondary)' }}>{req.completed}/{req.total} completed</span>
              </div>
              <SegmentedProgress
                segments={[
                  { label: 'Completed', value: req.completed, color: '#22c55e' },
                  { label: 'In Progress', value: req.inProgress, color: '#f59e0b' },
                  { label: 'Not Started', value: req.notStarted, color: '#ef4444' },
                ]}
                total={req.total}
                showLabels={false}
              />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid md:grid-cols-3 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>GPA Distribution</h2></CardHeader>
          <CardContent>
            <GradeDistributionChart distribution={data.gpaDistribution} title="" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>FAFSA Completion</h2></CardHeader>
          <CardContent>
            <SegmentedProgress
              segments={[
                { label: 'Completed', value: data.fafsaCompletion.completed, color: '#22c55e' },
                { label: 'In Progress', value: data.fafsaCompletion.inProgress, color: '#f59e0b' },
                { label: 'Not Started', value: data.fafsaCompletion.notStarted, color: '#ef4444' },
              ]}
              total={data.fafsaCompletion.total}
            />
            <div className="mt-3 text-center">
              <span className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>
                {((data.fafsaCompletion.completed / data.fafsaCompletion.total) * 100).toFixed(0)}%
              </span>
              <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>completion rate</div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>ACT/SAT</h2></CardHeader>
          <CardContent>
            <div className="text-center space-y-2">
              <div className="text-3xl font-bold" style={{ color: 'var(--accent)' }}>{data.actSatScores.avgComposite}</div>
              <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Average Composite</div>
              <div className="text-sm" style={{ color: 'var(--t-text)' }}>
                <strong>{data.actSatScores.meetingBenchmark}</strong> / {data.actSatScores.total} meeting benchmark
              </div>
              <div className="h-2 rounded-full overflow-hidden" style={{ background: 'var(--t-surface-alt)' }}>
                <div className="h-full rounded-full" style={{
                  width: `${(data.actSatScores.meetingBenchmark / data.actSatScores.total) * 100}%`,
                  background: '#3b82f6',
                }} />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Students Not On Track</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.students.filter((s) => !s.onTrack).map((s) => (
            <div key={s.id} className="px-5 py-3 flex items-center gap-3">
              <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
                style={{ background: 'var(--accent-light)', color: 'var(--accent)' }}>
                {s.name.charAt(0)}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  GPA: {s.gpa} | Credits: {s.creditsEarned}/{s.creditsRequired}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {s.missingRequirements.map((r) => (
                  <Badge key={r} variant="danger" size="sm">{r}</Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="grad-title">
      <div className="space-y-1">
        <h1 id="grad-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Graduation Readiness</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track progress toward graduation requirements, GPA, FAFSA, and test scores</p>
      </div>
      {children}
    </section>
  );
}
