'use client';

import { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Target, Award } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { EquityBar } from '@/components/dashboard/EquityBar';
import type { AssessmentDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: AssessmentDashboard } | { ok: false; error: string };

export default function AssessmentPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<AssessmentDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/assessment', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching assessment data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load assessment data" icon="alert" /></Shell>;

  return (
    <Shell>
      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Assessment Results</h2></CardHeader>
        <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
          {data.assessments.map((a) => {
            const total = a.proficiency.advanced + a.proficiency.proficient + a.proficiency.basic + a.proficiency.belowBasic;
            return (
              <div key={a.name} className="px-5 py-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{a.name}</span>
                    <Badge variant={a.type === 'state' ? 'purple' : 'info'} size="sm" className="ml-2">{a.type}</Badge>
                  </div>
                  <div className="flex gap-4 text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                    <span>Avg: <strong>{a.avgScore}</strong></span>
                    <span>Growth: <strong>{a.growth}th %ile</strong></span>
                  </div>
                </div>
                <SegmentedProgress
                  segments={[
                    { label: 'Advanced', value: a.proficiency.advanced, color: '#22c55e' },
                    { label: 'Proficient', value: a.proficiency.proficient, color: '#3b82f6' },
                    { label: 'Basic', value: a.proficiency.basic, color: '#f59e0b' },
                    { label: 'Below Basic', value: a.proficiency.belowBasic, color: '#ef4444' },
                  ]}
                  total={total}
                />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Strand Performance</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.strandPerformance.map((s) => (
                <div key={s.strand}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{s.strand}</span>
                    <span style={{ color: s.score >= s.benchmark ? '#22c55e' : '#ef4444' }}>
                      {s.score}% {s.score >= s.benchmark ? '(meets)' : `(benchmark: ${s.benchmark}%)`}
                    </span>
                  </div>
                  <div className="h-2 rounded-full overflow-hidden relative" style={{ background: 'var(--t-surface-alt)' }}>
                    <div className="h-full rounded-full" style={{ width: `${s.score}%`, background: s.score >= s.benchmark ? '#22c55e' : '#ef4444' }} />
                    <div className="absolute top-0 h-full w-0.5" style={{ left: `${s.benchmark}%`, background: 'var(--t-text-muted)' }} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Item Analysis (Hardest Questions)</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {[...data.itemAnalysis].sort((a, b) => a.correctPct - b.correctPct).map((item) => (
                <div key={item.question} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="text-sm" style={{ color: 'var(--t-text)' }}>{item.question}</div>
                    <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Standard: {item.standard}</div>
                  </div>
                  <Badge variant={item.correctPct >= 70 ? 'success' : item.correctPct >= 50 ? 'warning' : 'danger'} size="sm">
                    {item.correctPct}% correct
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Comparisons</h2></CardHeader>
        <CardContent>
          <EquityBar
            groups={data.comparisons.map((c) => ({ name: c.group, value: c.score }))}
            label="Average Score"
            maxValue={100}
          />
        </CardContent>
      </Card>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="assess-title">
      <div className="space-y-1">
        <h1 id="assess-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Assessment Dashboard</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Analyze benchmark and state assessment results with item analysis and strand performance</p>
      </div>
      {children}
    </section>
  );
}
