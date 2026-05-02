'use client';

import {
  Users, AlertTriangle, Calendar, Clock, ChevronRight,
  CheckCircle2, TrendingDown, BookOpen, Phone,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData } from '@/lib/data/generators';

// Mock counselor-specific data
const AT_RISK_STUDENTS = [
  { id: 'student-1', name: 'Jordan Williams',    grade: '10th', gpa: 1.8, missedDays: 8,  flag: 'gpa'        },
  { id: 'student-2', name: 'Cameron Davis',      grade: '11th', gpa: 2.1, missedDays: 12, flag: 'attendance' },
  { id: 'student-3', name: 'Riley Thompson',     grade: '9th',  gpa: 2.4, missedDays: 5,  flag: 'gpa'        },
  { id: 'student-4', name: 'Morgan Lee',         grade: '12th', gpa: 1.5, missedDays: 15, flag: 'both'       },
];

const UPCOMING_CHECKINS = [
  { id: 'ci-1', studentName: 'Jordan Williams', date: '2026-05-05T10:00:00Z', type: 'Academic Review' },
  { id: 'ci-2', studentName: 'Cameron Davis',   date: '2026-05-06T14:30:00Z', type: 'Attendance Plan'  },
  { id: 'ci-3', studentName: 'Riley Thompson',  date: '2026-05-07T09:00:00Z', type: 'Goal Setting'     },
];

const ATTENDANCE_ALERTS = [
  { studentName: 'Morgan Lee',     missedDays: 15, consecutiveDays: 3, lastSeen: '2026-04-28' },
  { studentName: 'Cameron Davis',  missedDays: 12, consecutiveDays: 2, lastSeen: '2026-04-29' },
  { studentName: 'Jordan Williams',missedDays: 8,  consecutiveDays: 1, lastSeen: '2026-04-30' },
];

function StatCard({ icon: Icon, label, value, bg, fg, sub }: {
  icon: React.ElementType; label: string; value: string | number; bg: string; fg: string; sub?: string;
}) {
  return (
    <Card className="flex items-center gap-3 p-4">
      <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: bg }} aria-hidden="true">
        <Icon className="w-5 h-5" style={{ color: fg }} />
      </div>
      <div>
        <div className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>{value}</div>
        <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{label}</div>
        {sub && <div className="text-[10px] mt-0.5" style={{ color: 'var(--t-text-muted)' }}>{sub}</div>}
      </div>
    </Card>
  );
}

function flagBadge(flag: string) {
  if (flag === 'both')       return <Badge variant="danger">GPA + Attendance</Badge>;
  if (flag === 'gpa')        return <Badge variant="warning">Low GPA</Badge>;
  if (flag === 'attendance') return <Badge variant="info">Attendance</Badge>;
  return null;
}

export default function CounselorDashboard() {
  const today = new Date();

  const atRiskCount = AT_RISK_STUDENTS.length;
  const caseloadCount = mockData.students.length;
  const nextCheckin = UPCOMING_CHECKINS[0];
  const nextCheckinDate = nextCheckin ? new Date(nextCheckin.date) : null;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">

      {/* Header */}
      <section aria-labelledby="counselor-heading">
        <h1
          id="counselor-heading"
          className="text-xl md:text-2xl font-bold"
          style={{ color: 'var(--t-text)' }}
        >
          Counselor Dashboard
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          Lincoln Park High School ·{' '}
          {today.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        </p>
      </section>

      {/* Stats */}
      <section aria-label="Caseload overview" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={Users}
          label="Total Caseload"
          value={caseloadCount}
          bg="var(--accent-light)"
          fg="var(--accent)"
          sub="assigned students"
        />
        <StatCard
          icon={AlertTriangle}
          label="At-Risk Students"
          value={atRiskCount}
          bg="var(--sem-danger-bg)"
          fg="var(--sem-danger-text)"
          sub="need intervention"
        />
        <StatCard
          icon={Calendar}
          label="Check-ins This Week"
          value={UPCOMING_CHECKINS.length}
          bg="var(--sem-info-bg)"
          fg="var(--sem-info-text)"
          sub="scheduled"
        />
        <StatCard
          icon={Clock}
          label="Next Check-in"
          value={nextCheckinDate ? nextCheckinDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
          bg="var(--sem-warning-bg)"
          fg="var(--sem-warning-text)"
          sub={nextCheckin?.studentName}
        />
      </section>

      <div className="grid lg:grid-cols-3 gap-4">
        {/* Main: At-risk list */}
        <div className="lg:col-span-2 space-y-4">

          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <AlertTriangle className="w-4 h-4" style={{ color: 'var(--sem-danger-text)' }} aria-hidden="true" />
                At-Risk Students
              </h2>
            </CardHeader>

            {AT_RISK_STUDENTS.length === 0 ? (
              <div className="flex flex-col items-center py-10 gap-2">
                <CheckCircle2 className="w-8 h-8" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                  No alerts — all students on track.
                </p>
              </div>
            ) : (
              <div
                className="divide-y"
                style={{ borderColor: 'var(--t-border)' }}
                role="list"
                aria-label="At-risk students"
              >
                {AT_RISK_STUDENTS.map(student => (
                  <Link
                    key={student.id}
                    href={`/profile?studentId=${student.id}`}
                    className="group flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:bg-[var(--t-hover-bg)]"
                    role="listitem"
                  >
                    {/* Avatar */}
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                      style={{ background: 'var(--accent)' }}
                      aria-hidden="true"
                    >
                      {student.name.split(' ').map(n => n[0]).join('')}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>
                          {student.name}
                        </span>
                        <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                          {student.grade}
                        </span>
                        {flagBadge(student.flag)}
                      </div>
                      <div className="flex items-center gap-4 mt-1 text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                        <span className="flex items-center gap-1">
                          <TrendingDown className="w-3 h-3" style={{ color: 'var(--sem-danger-text)' }} aria-hidden="true" />
                          GPA: <strong style={{ color: 'var(--sem-danger-text)' }}>{student.gpa.toFixed(1)}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" aria-hidden="true" />
                          {student.missedDays} days missed
                        </span>
                      </div>
                      {/* GPA bar */}
                      <div className="flex items-center gap-2 mt-1.5">
                        <ProgressBar
                          value={(student.gpa / 4) * 100}
                          color={student.gpa < 2.0 ? '#ef4444' : '#f59e0b'}
                          className="flex-1"
                          aria-label={`GPA ${student.gpa} out of 4.0`}
                        />
                        <span className="text-xs shrink-0" style={{ color: 'var(--t-text-muted)' }}>
                          {student.gpa.toFixed(1)}/4.0
                        </span>
                      </div>
                    </div>

                    <ChevronRight
                      className="w-4 h-4 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ color: 'var(--accent)' }}
                      aria-hidden="true"
                    />
                  </Link>
                ))}
              </div>
            )}
          </Card>

          {/* Attendance alerts */}
          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <Clock className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
                Attendance Alerts
              </h2>
            </CardHeader>
            <div
              className="divide-y"
              style={{ borderColor: 'var(--t-border)' }}
              role="list"
              aria-label="Attendance alerts"
            >
              {ATTENDANCE_ALERTS.map((alert, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3" role="listitem">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0"
                    style={{ background: alert.missedDays >= 10 ? 'var(--sem-danger-text)' : 'var(--sem-warning-text)' }}
                    aria-hidden="true"
                  >
                    {alert.studentName.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>
                      {alert.studentName}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                      {alert.missedDays} total absent · {alert.consecutiveDays} consecutive · Last: {new Date(alert.lastSeen).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </div>
                  </div>
                  <Badge variant={alert.missedDays >= 10 ? 'danger' : 'warning'}>
                    {alert.missedDays} days
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Right column: upcoming check-ins */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <Calendar className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                Upcoming Check-ins
              </h2>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
              {UPCOMING_CHECKINS.map(ci => {
                const d = new Date(ci.date);
                return (
                  <div key={ci.id} className="px-5 py-3">
                    <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>
                      {ci.studentName}
                    </div>
                    <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                      {ci.type}
                    </div>
                    <div className="flex items-center gap-1 mt-1 text-xs" style={{ color: 'var(--t-text-muted)' }}>
                      <Clock className="w-3 h-3" aria-hidden="true" />
                      {d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      {' · '}
                      {d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="p-4">
              <Link
                href="/calendar"
                className="flex items-center justify-center gap-2 w-full py-2 rounded-lg text-sm font-medium transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                style={{ border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
              >
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Schedule Check-in
              </Link>
            </div>
          </Card>

          {/* Quick actions */}
          <Card>
            <CardHeader>
              <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Quick Actions</h2>
            </CardHeader>
            <CardContent className="space-y-2">
              {[
                { label: 'View Progress Reports', href: '/progress-reports', icon: BookOpen },
                { label: 'Attendance Records',    href: '/attendance',       icon: Clock },
                { label: 'Message a Teacher',     href: '/messages',         icon: Phone },
              ].map(({ label, href, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
                  style={{ color: 'var(--t-text-secondary)' }}
                >
                  <Icon className="w-4 h-4 shrink-0" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  {label}
                  <ChevronRight className="w-3.5 h-3.5 ml-auto" aria-hidden="true" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
