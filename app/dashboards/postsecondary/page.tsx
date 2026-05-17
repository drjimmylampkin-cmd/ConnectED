'use client';

import { useEffect, useState } from 'react';
import { GraduationCap, Award, FileText, DollarSign, Briefcase } from 'lucide-react';
import { KPICard } from '@/components/dashboard/KPICard';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { SegmentedProgress } from '@/components/dashboard/ProgressBar';
import { EquityBar } from '@/components/dashboard/EquityBar';
import type { PostsecondaryDashboard } from '@/lib/analytics/k12-dashboards';
import { useSession } from '@/components/auth/SessionProvider';
import { EmptyState } from '@/components/ui/EmptyState';

type ApiEnvelope = { ok: true; data: PostsecondaryDashboard } | { ok: false; error: string };

export default function PostsecondaryPage() {
  const { user, isLoading: sessionLoading } = useSession();
  const [data, setData] = useState<PostsecondaryDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/dashboard/postsecondary', { credentials: 'same-origin', signal: controller.signal })
      .then((r) => r.json() as Promise<ApiEnvelope>)
      .then((res) => { if (res.ok) setData(res.data); })
      .catch(() => {})
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  if (sessionLoading || loading) return <Shell><EmptyState title="Loading..." description="Fetching postsecondary data" /></Shell>;
  if (!user) return <Shell><EmptyState title="Unauthorized" description="Please sign in" icon="lock" /></Shell>;
  if (!data) return <Shell><EmptyState title="Error" description="Unable to load postsecondary data" icon="alert" /></Shell>;

  return (
    <Shell>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KPICard title="College Ready" value={data.summary.collegeReady} icon={GraduationCap} variant="success"
          subtitle={`${((data.summary.collegeReady / data.summary.totalSeniors) * 100).toFixed(0)}% of seniors`} />
        <KPICard title="Career Ready" value={data.summary.careerReady} icon={Briefcase} iconColor="#8b5cf6" />
        <KPICard title="Dual Ready" value={data.summary.dualReady} icon={Award} iconColor="#3b82f6" />
        <KPICard title="Scholarships Awarded" value={`$${(data.scholarshipApplications.totalAmount / 1_000_000).toFixed(1)}M`} icon={DollarSign} variant="success" />
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>FAFSA Completion</h2></CardHeader>
          <CardContent>
            <SegmentedProgress
              segments={[
                { label: 'Completed', value: data.fafsaCompletion.completed, color: '#22c55e' },
                { label: 'In Progress', value: data.fafsaCompletion.inProgress, color: '#f59e0b' },
                { label: 'Not Started', value: data.fafsaCompletion.notStarted, color: '#ef4444' },
              ]}
              total={data.fafsaCompletion.completed + data.fafsaCompletion.inProgress + data.fafsaCompletion.notStarted}
            />
            <div className="mt-3 text-xs" style={{ color: 'var(--t-text-muted)' }}>Deadline: {data.fafsaCompletion.deadline}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>College Acceptances</h2></CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>{data.collegeAcceptances.applied}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Applied</div>
              </div>
              <div>
                <div className="text-2xl font-bold" style={{ color: '#22c55e' }}>{data.collegeAcceptances.accepted}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Accepted</div>
              </div>
              <div>
                <div className="text-2xl font-bold" style={{ color: '#3b82f6' }}>
                  {data.collegeAcceptances.applied > 0 ? ((data.collegeAcceptances.accepted / data.collegeAcceptances.applied) * 100).toFixed(0) : 0}%
                </div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Accept Rate</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>ACT/SAT Scores by Subject</h2></CardHeader>
        <CardContent>
          <div className="space-y-3">
            {data.actSatScores.map((s) => (
              <div key={s.subject}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: 'var(--t-text)' }}>{s.subject}</span>
                  <span style={{ color: s.avgScore >= s.benchmark ? '#22c55e' : '#ef4444' }}>
                    Avg: {s.avgScore} (benchmark: {s.benchmark})
                  </span>
                </div>
                <div className="h-2 rounded-full overflow-hidden relative" style={{ background: 'var(--t-surface-alt)' }}>
                  <div className="h-full rounded-full" style={{
                    width: `${(s.meetingBenchmark / data.summary.totalSeniors) * 100}%`,
                    background: s.avgScore >= s.benchmark ? '#22c55e' : '#ef4444',
                  }} />
                </div>
                <div className="text-[10px] text-right" style={{ color: 'var(--t-text-muted)' }}>
                  {s.meetingBenchmark}/{data.summary.totalSeniors} meeting benchmark
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Industry Certifications</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.industryCertifications.map((cert) => (
                <div key={cert.name}>
                  <div className="flex justify-between text-xs mb-1">
                    <span style={{ color: 'var(--t-text)' }}>{cert.name}</span>
                    <span style={{ color: 'var(--t-text-secondary)' }}>{cert.earned}/{cert.total}</span>
                  </div>
                  <SegmentedProgress
                    segments={[
                      { label: 'Earned', value: cert.earned, color: '#22c55e' },
                      { label: 'In Progress', value: cert.inProgress, color: '#f59e0b' },
                    ]}
                    total={cert.total}
                    showLabels={false}
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Career Pathways</h2></CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.careerPathways.map((p) => (
                <div key={p.pathway} className="flex items-center gap-3 text-sm">
                  <span className="flex-1" style={{ color: 'var(--t-text)' }}>{p.pathway}</span>
                  <Badge variant="info" size="sm">{p.enrolled} enrolled</Badge>
                  <Badge variant="success" size="sm">{p.certifications} certs</Badge>
                  <Badge variant="purple" size="sm">{p.internships} interns</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </Shell>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-7xl space-y-6 p-4 md:p-6" aria-labelledby="ps-title">
      <div className="space-y-1">
        <h1 id="ps-title" className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Postsecondary Readiness</h1>
        <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Track college and career readiness indicators, certifications, and FAFSA completion</p>
      </div>
      {children}
    </section>
  );
}
