'use client';

import { useEffect, useState } from 'react';
import { BookOpen, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { MasteryHeatMap } from '@/components/dashboard/MasteryHeatMap';
import type { StandardsMasteryDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: StandardsMasteryDashboard } | { ok: false; error: string };

export default function StandardsMasteryPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<StandardsMasteryDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/standards-mastery', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching standards data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load standards data" icon="alert" /></Shell>;

  const total = data.overallMastery.mastered + data.overallMastery.developing + data.overallMastery.approaching + data.overallMastery.notStarted;

  return (
    <Shell>
      <div className="flex items-center gap-2 text-sm" style={{ color: 'var(--t-text-secondary)' }}>
        <Badge variant="info">{data.subject}</Badge>
        <Badge variant="default">Grade {data.gradeLevel}</Badge>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="Mastered" value={data.overallMastery.mastered} icon={CheckCircle2} variant="success"
          subtitle={`${((data.overallMastery.mastered / total) * 100).toFixed(0)}%`} />
        <KPICard title="Developing" value={data.overallMastery.developing} icon={Clock} iconColor="#3b82f6" />
        <KPICard title="Approaching" value={data.overallMastery.approaching} icon={Clock} variant="warning" />
        <KPICard title="Not Started" value={data.overallMastery.notStarted} icon={AlertCircle} variant="danger" />
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Overall Mastery Distribution</h2></CardHeader>
        <CardContent>
          <SegmentedProgress
            segments={[
              { label: 'Mastered', value: data.overallMastery.mastered, color: '#22c55e' },
              { label: 'Developing', value: data.overallMastery.developing, color: '#3b82f6' },
              { label: 'Approaching', value: data.overallMastery.approaching, color: '#f59e0b' },
              { label: 'Not Started', value: data.overallMastery.notStarted, color: '#ef4444' },
            ]}
            total={total}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Standards Detail</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.standards.map((std) => (
            <div key={std.code} className="px-5 py-3 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-mono font-medium" style={{ color: 'var(--accent)' }}>{std.code}</span>
                  <span className="text-sm ml-2" style={{ color: 'var(--t-text)' }}>{std.title}</span>
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>Avg: {std.avgScore.toFixed(0)}%</span>
                  {std.reteachRecommended && <Badge variant="danger" size="sm">Reteach</Badge>}
                </div>
              </div>
              <SegmentedProgress
                segments={[
                  { label: 'Mastered', value: std.mastered, color: '#22c55e' },
                  { label: 'Developing', value: std.developing, color: '#3b82f6' },
                  { label: 'Approaching', value: std.approaching, color: '#f59e0b' },
                  { label: 'Not Started', value: std.notStarted, color: '#ef4444' },
                ]}
                total={std.totalStudents}
                showLabels={false}
              />
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Student Mastery Heat Map</h2></CardHeader>
        <CardContent>
          <MasteryHeatMap
            students={data.heatMapData}
            standards={data.standards.map((s) => s.code)}
          />
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="sm-title">
      <div className="space-y-1">
        <h1 id="sm-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Standards Mastery</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track student mastery of academic standards with heat maps and progress indicators</p>
      </div>
      {children}
    </section>
  );
}
