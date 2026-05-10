import { ApiResourcePage } from '@/components/app/ApiResourcePage';

import { useState, useEffect } from 'react';
import {
  Users, BookOpen, TrendingUp, AlertTriangle, CheckCircle,
  Clock, BarChart3, Loader2, Plus, Search, RefreshCw,
  Shield, Activity, Bot, ShieldAlert, GraduationCap, Building2, PlugZap, Wifi, WifiOff, Settings, PlayCircle,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { UserAvatar } from '@/components/profile/UserAvatar';
import { KPICard } from '@/components/dashboard/KPICard';
import { GradeDistributionChart } from '@/components/dashboard/GradeDistributionChart';
import { IntegrityMetrics } from '@/components/dashboard/IntegrityMetrics';
import { getMockAdminDashboard } from '@/lib/analytics/dashboard';
import type { RoleName } from '@/types/auth';

// ─── types ────────────────────────────────────────────────────────────────────

interface AnalyticsSummary {
  users:       { total: number; activeToday: number; activeWeek: number; byRole: Record<string, number> };
  courses:     { total: number; published: number; archived: number };
  submissions: { total: number; graded: number; pending: number; late: number };
  risk:        { low: number; medium: number; high: number; critical: number };
  topEvents:   { event: string; count: number }[];
}

interface AdminUser {
  id: string; email: string; firstName: string; lastName: string;
  roles: RoleName[]; isActive: boolean; createdAt: string;
}

interface IntegrationSummary {
  type: string; name: string; displayName: string; capabilities: string[]; configured: boolean; enabled: boolean;
  status: string; connected: boolean; lastHealthAt: string | null; lastSyncAt: string | null; lastError: string | null;
  configSchema: Array<{ key: string; label: string; secret?: boolean; required: boolean; placeholder?: string }>;
  recentRuns: Array<{ id: string; operation: string; status: string; startedAt: string; finishedAt: string | null; error: string | null }>;
}

// ─── sub-components ───────────────────────────────────────────────────────────

function StatTile({
  icon: Icon, label, value, sub, color,
}: { icon: React.ElementType; label: string; value: string | number; sub?: string; color: string }) {
  return (
    <div className="rounded-2xl p-5 flex items-center gap-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
      <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}20` }}>
        <Icon className="w-5 h-5" style={{ color }} aria-hidden="true" />
      </div>
      <div>
        <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{value}</div>
        <div className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
        {sub && <div className="text-[11px] mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>{sub}</div>}
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const map: Record<string, 'primary' | 'success' | 'warning' | 'danger' | 'default'> = {
    student: 'primary', teacher: 'success', school_admin: 'danger',
    parent: 'warning', counselor: 'default',
  };
  return <Badge variant={map[role] ?? 'default'}>{role.replace(/_/g, ' ')}</Badge>;
}

// ─── page ──────────────────────────────────────────────────────────────────���─

export default function AdminPage() {
  const [analytics,     setAnalytics]     = useState<AnalyticsSummary | null>(null);
  const [users,         setUsers]         = useState<AdminUser[]>([]);
  const [loadingStats,  setLoadingStats]  = useState(true);
  const [loadingUsers,  setLoadingUsers]  = useState(true);
  const [search,        setSearch]        = useState('');
  const [roleFilter,    setRoleFilter]    = useState('');
  const [showAddUser,   setShowAddUser]   = useState(false);
  const [newUser,       setNewUser]       = useState({ firstName: '', lastName: '', email: '', role: 'student' });
  const [creating,      setCreating]      = useState(false);
  const [integrations,  setIntegrations]  = useState<IntegrationSummary[]>([]);
  const [loadingIntegrations, setLoadingIntegrations] = useState(true);
  const [selectedIntegration, setSelectedIntegration] = useState<string | null>(null);
  const [integrationConfig, setIntegrationConfig] = useState<Record<string, string>>({});
  const [integrationBusy, setIntegrationBusy] = useState<string | null>(null);
  const adminDashboard = getMockAdminDashboard();

  useEffect(() => {
    fetch('/api/admin/analytics')
      .then(r => r.json())
      .then(d => { if (d.ok) setAnalytics(d.data); })
      .finally(() => setLoadingStats(false));
  }, []);

  function fetchUsers() {
    setLoadingUsers(true);
    const params = new URLSearchParams();
    if (search)     params.set('search', search);
    if (roleFilter) params.set('role', roleFilter);
    fetch(`/api/admin/users?${params}`)
      .then(r => r.json())
      .then(d => { if (d.ok) setUsers(d.data.users); })
      .finally(() => setLoadingUsers(false));
  }

  useEffect(() => { fetchUsers(); }, [search, roleFilter]);

  function fetchIntegrations() {
    setLoadingIntegrations(true);
    fetch('/api/admin/integrations')
      .then(r => r.json())
      .then(d => { if (d.ok) setIntegrations(d.data); })
      .finally(() => setLoadingIntegrations(false));
  }

  useEffect(() => { fetchIntegrations(); }, []);

  async function handleSaveIntegration(integration: IntegrationSummary) {
    setIntegrationBusy(`${integration.type}:save`);
    try {
      await fetch('/api/admin/integrations', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: integration.type, config: integrationConfig }) });
      setIntegrationConfig({});
      setSelectedIntegration(null);
      fetchIntegrations();
    } finally { setIntegrationBusy(null); }
  }

  async function handleIntegrationAction(type: string, action: 'test' | 'enable' | 'disable' | 'sync') {
    setIntegrationBusy(`${type}:${action}`);
    try {
      if (action === 'test') await fetch(`/api/admin/integrations/${type}/test`, { method: 'POST' });
      if (action === 'sync') await fetch(`/api/admin/integrations/${type}/sync`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ operation: 'sync' }) });
      if (action === 'enable' || action === 'disable') await fetch(`/api/admin/integrations/${type}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: action === 'enable' }) });
      fetchIntegrations();
    } finally { setIntegrationBusy(null); }
  }

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/admin/users', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(newUser),
      });
      const data = await res.json();
      if (data.ok) {
        setUsers(prev => [data.data, ...prev]);
        setNewUser({ firstName: '', lastName: '', email: '', role: 'student' });
        setShowAddUser(false);
      }
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <section aria-labelledby="admin-heading">
          <h1 id="admin-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Shield className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            School Administration
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Abraham Lincoln High School · Fall 2025–26
          </p>
        </section>
        <button
          onClick={() => { setLoadingStats(true); fetch('/api/admin/analytics').then(r => r.json()).then(d => { if (d.ok) setAnalytics(d.data); }).finally(() => setLoadingStats(false)); }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
          aria-label="Refresh analytics"
        >
          <RefreshCw className="w-4 h-4" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {/* Stats grid */}
      {loadingStats ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading statistics" />
        </div>
      ) : analytics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatTile icon={Users}    label="Total Users"    value={analytics.users.total}                color="var(--accent)"              sub={`${analytics.users.activeToday} active today`} />
          <StatTile icon={BookOpen} label="Courses"        value={analytics.courses.published}          color="var(--sem-success-text)"    sub={`${analytics.courses.total} total`} />
          <StatTile icon={CheckCircle} label="Graded"      value={analytics.submissions.graded}         color="#0891b2"                    sub={`${analytics.submissions.pending} pending`} />
          <StatTile icon={AlertTriangle} label="At-Risk"   value={analytics.risk.high + analytics.risk.critical} color="var(--sem-danger-text)"  sub="high + critical tier" />
        </div>
      )}

      {/* Institutional KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard title="Total Students" value={adminDashboard.school.totalStudents.toLocaleString()} icon={GraduationCap} trend={{ value: 1.2, label: 'vs last term' }} />
        <KPICard title="Completion Rate" value={`${adminDashboard.completionRates.overall}%`} icon={CheckCircle} variant="success" trend={{ value: 2.1, label: 'vs last term' }} />
        <KPICard title="Attendance Rate" value={`${adminDashboard.attendanceRate}%`} icon={Activity} variant="success" />
        <KPICard title="AI/Plagiarism Flags" value={adminDashboard.integrityAnalytics.aiDetectionTotal + adminDashboard.integrityAnalytics.plagiarismTotal} icon={ShieldAlert} variant="warning" subtitle="This term" />
      </div>

      {/* Tabs */}
      <Tabs.Root defaultValue="users">
        <Tabs.List className="flex gap-1 rounded-lg p-1 mb-4 overflow-x-auto" style={{ background: 'var(--t-tab-bg)' }} aria-label="Admin sections">
          {[
            { value: 'users',     label: 'Users',     icon: Users },
            { value: 'analytics', label: 'Analytics', icon: BarChart3 },
            { value: 'integrity', label: 'Integrity',  icon: ShieldAlert },
            { value: 'integrations', label: 'Integrations', icon: PlugZap },
            { value: 'risk',      label: 'Risk',      icon: AlertTriangle },
          ].map(({ value, label, icon: Icon }) => (
            <Tabs.Trigger key={value} value={value}
              className="flex items-center gap-1.5 flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold whitespace-nowrap"
              style={{ color: 'var(--t-text-muted)' }}>
              <Icon className="w-4 h-4" aria-hidden="true" />
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* ── Users tab ────────────────────────────────────────────────────── */}
        <Tabs.Content value="users">
          <div className="space-y-4">
            <div className="flex gap-3 flex-wrap">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />
                <input
                  type="search" value={search} onChange={e => setSearch(e.target.value)}
                  placeholder="Search users…"
                  className="w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none"
                  style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                  aria-label="Search users"
                />
              </div>
              <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
                className="px-3 py-2 rounded-lg text-sm outline-none"
                style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                aria-label="Filter by role">
                <option value="">All roles</option>
                {['student', 'teacher', 'school_admin', 'parent', 'counselor'].map(r => <option key={r}>{r}</option>)}
              </select>
              <button
                onClick={() => setShowAddUser(v => !v)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-white text-sm font-medium"
                style={{ background: 'var(--accent)' }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Add User
              </button>
            </div>

            {/* Add user form */}
            {showAddUser && (
              <form
                onSubmit={handleCreateUser}
                className="rounded-xl p-5 space-y-4"
                style={{ background: 'var(--t-surface)', border: '1px solid var(--accent)' }}
                aria-label="Add user form"
              >
                <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>New User</h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { label: 'First name', key: 'firstName', type: 'text' },
                    { label: 'Last name',  key: 'lastName',  type: 'text' },
                    { label: 'Email',      key: 'email',     type: 'email' },
                  ].map(({ label, key, type }) => (
                    <div key={key}>
                      <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text)' }}>{label}</label>
                      <input
                        type={type} required
                        value={(newUser as Record<string, string>)[key]}
                        onChange={e => setNewUser(prev => ({ ...prev, [key]: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                        style={{ background: 'var(--t-bg)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text)' }}>Role</label>
                    <select
                      value={newUser.role}
                      onChange={e => setNewUser(prev => ({ ...prev, role: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                      style={{ background: 'var(--t-bg)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                    >
                      {['student', 'teacher', 'school_admin', 'parent', 'counselor'].map(r => <option key={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={creating}
                    className="px-4 py-2 rounded-lg text-white text-sm disabled:opacity-60"
                    style={{ background: 'var(--accent)' }}>
                    {creating ? 'Creating…' : 'Create User'}
                  </button>
                  <button type="button" onClick={() => setShowAddUser(false)}
                    className="px-4 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-bg)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* User table */}
            <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
              <div
                className="grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-2.5 text-xs font-semibold"
                style={{ background: 'var(--t-tab-bg)', color: 'var(--t-text-secondary)', borderBottom: '1px solid var(--t-border)' }}
                role="row"
              >
                <span role="columnheader">User</span>
                <span role="columnheader">Email</span>
                <span role="columnheader">Role</span>
                <span role="columnheader">Status</span>
              </div>
              {loadingUsers ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading users" /></div>
              ) : users.map(user => (
                <div
                  key={user.id}
                  className="grid grid-cols-[auto_1fr_auto_auto] gap-4 px-5 py-3 items-center border-t"
                  style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface)' }}
                  role="row"
                >
                  <UserAvatar firstName={user.firstName} lastName={user.lastName} size="sm" />
                  <div className="min-w-0" role="cell">
                    <div className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                      {user.firstName} {user.lastName}
                    </div>
                    <div className="text-xs truncate" style={{ color: 'var(--t-text-secondary)' }}>{user.email}</div>
                  </div>
                  <div role="cell" className="flex flex-wrap gap-1">
                    {user.roles.map(r => <RoleBadge key={r} role={r} />)}
                  </div>
                  <div role="cell">
                    {user.isActive
                      ? <Badge variant="success">Active</Badge>
                      : <Badge variant="danger">Inactive</Badge>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Tabs.Content>

        {/* ── Analytics tab ─────────────────────────────────────────────────── */}
        <Tabs.Content value="analytics">
          {analytics && (
            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                {/* Activity */}
                <div className="rounded-2xl p-5 space-y-3" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                  <h3 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                    <Activity className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    User Activity
                  </h3>
                  <div className="space-y-2">
                    <ProgressBar label="Active Today"      value={analytics.users.activeToday} max={analytics.users.total} />
                    <ProgressBar label="Active This Week"  value={analytics.users.activeWeek}  max={analytics.users.total} />
                  </div>
                </div>

                {/* Role breakdown */}
                <div className="rounded-2xl p-5 space-y-3" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Users by Role</h3>
                  <div className="space-y-2">
                    {Object.entries(analytics.users.byRole).map(([role, count]) => (
                      <div key={role} className="flex items-center justify-between text-sm">
                        <RoleBadge role={role} />
                        <span style={{ color: 'var(--t-text)' }}>{count}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top events */}
              <div className="rounded-2xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--t-text)' }}>Top Events (7 days)</h3>
                {analytics.topEvents.length === 0 ? (
                  <p className="text-sm text-center py-4" style={{ color: 'var(--t-text-secondary)' }}>No events yet — start using the app to generate data.</p>
                ) : (
                  <div className="space-y-2">
                    {analytics.topEvents.map(({ event, count }) => (
                      <ProgressBar key={event} label={event} value={count} max={analytics.topEvents[0]?.count ?? 1} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </Tabs.Content>

        {/* ── Integrity tab ──────────────────────────────────────────────── */}
        <Tabs.Content value="integrity">
          <div className="space-y-4">
            <div className="grid sm:grid-cols-3 gap-3">
              <KPICard title="AI Detection Flags" value={adminDashboard.integrityAnalytics.aiDetectionTotal} icon={Bot} variant="warning" subtitle="This term — probabilistic" />
              <KPICard title="Plagiarism Flags" value={adminDashboard.integrityAnalytics.plagiarismTotal} icon={ShieldAlert} variant="warning" subtitle="This term" />
              <KPICard title="High/Critical Flags" value={
                (adminDashboard.integrityAnalytics.aiDetectionByRisk.high ?? 0) +
                (adminDashboard.integrityAnalytics.aiDetectionByRisk.critical ?? 0) +
                (adminDashboard.integrityAnalytics.plagiarismByRisk.high ?? 0) +
                (adminDashboard.integrityAnalytics.plagiarismByRisk.critical ?? 0)
              } icon={AlertTriangle} variant="danger" />
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--t-text)' }}>AI Detection by Risk Level</h3>
                <div className="space-y-2">
                  {Object.entries(adminDashboard.integrityAnalytics.aiDetectionByRisk).map(([level, count]) => (
                    <ProgressBar key={level} label={`${level.charAt(0).toUpperCase() + level.slice(1)}: ${count}`}
                      value={count}
                      max={Math.max(...Object.values(adminDashboard.integrityAnalytics.aiDetectionByRisk))}
                      color={level === 'critical' ? '#7c3aed' : level === 'high' ? '#dc2626' : level === 'medium' ? '#d97706' : '#16a34a'}
                      className="mb-1"
                    />
                  ))}
                </div>
              </div>
              <div className="rounded-xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--t-text)' }}>Plagiarism by Risk Level</h3>
                <div className="space-y-2">
                  {Object.entries(adminDashboard.integrityAnalytics.plagiarismByRisk).map(([level, count]) => (
                    <ProgressBar key={level} label={`${level.charAt(0).toUpperCase() + level.slice(1)}: ${count}`}
                      value={count}
                      max={Math.max(...Object.values(adminDashboard.integrityAnalytics.plagiarismByRisk))}
                      color={level === 'critical' ? '#7c3aed' : level === 'high' ? '#dc2626' : level === 'medium' ? '#d97706' : '#16a34a'}
                      className="mb-1"
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
              <h3 className="text-sm font-semibold mb-4" style={{ color: 'var(--t-text)' }}>Top Courses by Integrity Flags</h3>
              <div className="space-y-2">
                {adminDashboard.topCoursesByConcerns.map((c, i) => (
                  <div key={i} className="flex items-center justify-between py-2 border-b last:border-0" style={{ borderColor: 'var(--t-border)' }}>
                    <span className="text-sm" style={{ color: 'var(--t-text)' }}>{c.courseTitle}</span>
                    <Badge variant={c.flags >= 6 ? 'danger' : c.flags >= 4 ? 'warning' : 'default'}>{c.flags} flags</Badge>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs px-1" style={{ color: 'var(--t-text-muted)' }}>
              AI detection scores are probabilistic estimates. No disciplinary action should be taken based solely on these scores.
              Always verify with direct student conversation and review of prior work.
            </p>
          </div>
        </Tabs.Content>


        {/* ── Integrations tab ─────────────────────────────────────────────── */}
        <Tabs.Content value="integrations">
          <div className="space-y-4">
            <div className="rounded-2xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
              <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
                <div>
                  <h2 className="text-lg font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                    <PlugZap className="w-5 h-5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    Production Integrations
                  </h2>
                  <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                    Configure encrypted provider credentials, test health, and only enable adapters after a passing health check.
                  </p>
                </div>
                <button onClick={fetchIntegrations} className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-tab-bg)', color: 'var(--t-text)' }}>
                  <RefreshCw className="w-4 h-4" aria-hidden="true" /> Refresh health
                </button>
              </div>

              {loadingIntegrations ? (
                <div className="flex justify-center py-8"><Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading integrations" /></div>
              ) : (
                <div className="grid lg:grid-cols-2 gap-4">
                  {integrations.map(integration => {
                    const connected = integration.connected;
                    return (
                      <div key={integration.type} className="rounded-xl p-4 space-y-3" style={{ background: 'var(--t-bg)', border: '1px solid var(--t-border)' }}>
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                              {connected ? <Wifi className="w-4 h-4 text-green-600" /> : <WifiOff className="w-4 h-4 text-amber-600" />}
                              {integration.displayName}
                            </h3>
                            <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{integration.capabilities.join(' · ')}</p>
                          </div>
                          <Badge variant={connected ? 'success' : integration.status === 'disabled' ? 'default' : 'warning'}>{connected ? 'Connected' : integration.status.replace(/_/g, ' ')}</Badge>
                        </div>
                        <div className="text-xs space-y-1" style={{ color: 'var(--t-text-secondary)' }}>
                          <div>Last health: {integration.lastHealthAt ? new Date(integration.lastHealthAt).toLocaleString() : 'Not checked'}</div>
                          <div>Last sync: {integration.lastSyncAt ? new Date(integration.lastSyncAt).toLocaleString() : 'Never'}</div>
                          {integration.lastError && <div className="text-red-600">Last error: {integration.lastError}</div>}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button onClick={() => setSelectedIntegration(selectedIntegration === integration.type ? null : integration.type)} className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1" style={{ background: 'var(--t-surface)', color: 'var(--t-text)', border: '1px solid var(--t-border)' }}><Settings className="w-3 h-3" /> Configure</button>
                          <button onClick={() => handleIntegrationAction(integration.type, 'test')} disabled={integrationBusy === `${integration.type}:test`} className="px-3 py-1.5 rounded-lg text-xs" style={{ background: 'var(--t-surface)', color: 'var(--t-text)', border: '1px solid var(--t-border)' }}>Test</button>
                          <button onClick={() => handleIntegrationAction(integration.type, integration.enabled ? 'disable' : 'enable')} disabled={integrationBusy === `${integration.type}:enable` || integrationBusy === `${integration.type}:disable`} className="px-3 py-1.5 rounded-lg text-xs" style={{ background: integration.enabled ? 'var(--t-surface)' : 'var(--accent)', color: integration.enabled ? 'var(--t-text)' : 'white', border: '1px solid var(--t-border)' }}>{integration.enabled ? 'Disable' : 'Enable'}</button>
                          <button onClick={() => handleIntegrationAction(integration.type, 'sync')} disabled={!integration.enabled || integrationBusy === `${integration.type}:sync`} className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-1" style={{ background: 'var(--t-surface)', color: 'var(--t-text)', border: '1px solid var(--t-border)' }}><PlayCircle className="w-3 h-3" /> Queue sync</button>
                        </div>
                        {selectedIntegration === integration.type && (
                          <div className="grid gap-2 pt-2 border-t" style={{ borderColor: 'var(--t-border)' }}>
                            {integration.configSchema.map(field => (
                              <label key={field.key} className="text-xs font-medium" style={{ color: 'var(--t-text)' }}>
                                {field.label}{field.required ? ' *' : ''}
                                <input type={field.secret ? 'password' : 'text'} placeholder={field.placeholder ?? field.key} value={integrationConfig[field.key] ?? ''} onChange={e => setIntegrationConfig(prev => ({ ...prev, [field.key]: e.target.value }))} className="mt-1 w-full px-3 py-2 rounded-lg outline-none" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }} />
                              </label>
                            ))}
                            <button onClick={() => handleSaveIntegration(integration)} disabled={integrationBusy === `${integration.type}:save`} className="justify-self-start px-4 py-2 rounded-lg text-sm text-white" style={{ background: 'var(--accent)' }}>Save encrypted config</button>
                          </div>
                        )}
                        {integration.recentRuns.length > 0 && (
                          <div className="pt-2 border-t text-xs" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text-secondary)' }}>
                            <div className="font-semibold mb-1" style={{ color: 'var(--t-text)' }}>Recent jobs</div>
                            {integration.recentRuns.slice(0, 3).map(run => <div key={run.id}>{run.operation} · {run.status} · {new Date(run.startedAt).toLocaleString()}</div>)}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </Tabs.Content>

        {/* ── Risk tab ──────────────────────────────────────────────────────── */}
        <Tabs.Content value="risk">
          {analytics && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {([ ['low', '#16a34a'], ['medium', '#d97706'], ['high', '#dc2626'], ['critical', '#7c3aed'] ] as const).map(([tier, color]) => (
                  <div key={tier} className="rounded-2xl p-4 text-center" style={{ background: 'var(--t-surface)', border: `2px solid ${color}30` }}>
                    <div className="text-3xl font-black" style={{ color }}>{analytics.risk[tier]}</div>
                    <div className="text-xs font-semibold capitalize mt-1" style={{ color }}>{tier}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-2xl p-5" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
                <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--t-text)' }}>Risk Distribution</h3>
                {(['low', 'medium', 'high', 'critical'] as const).map(tier => {
                  const total = Object.values(analytics.risk).reduce((s, v) => s + v, 0);
                  return (
                    <ProgressBar
                      key={tier}
                      label={`${tier.charAt(0).toUpperCase() + tier.slice(1)}: ${analytics.risk[tier]}`}
                      value={analytics.risk[tier]}
                      max={total || 1}
                      className="mb-2"
                    />
                  );
                })}
              </div>
              <p className="text-xs text-center" style={{ color: 'var(--t-text-secondary)' }}>
                Risk scores are AI-computed and updated nightly. Always verify with counseling staff before intervention.
              </p>
            </div>
          )}
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
export default function Page() {
  return <ApiResourcePage titleKey="admin.title" descriptionKey="admin.description" endpoint="/api/admin/analytics" />;
}
