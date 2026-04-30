'use client';

import { useState } from 'react';
import {
  User, BookOpen, ClipboardList, ShieldAlert, Award,
  MessageSquare, TrendingUp, TrendingDown, Minus, AlertTriangle,
  CheckCircle, Clock,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { ProfileCard } from '@/components/profile/ProfileCard';
import { useSession } from '@/components/auth/SessionProvider';
import { mockData } from '@/lib/data/generators';

const COURSES = mockData.courses.slice(0, 5);
const ASSIGNMENTS = mockData.assignments.slice(0, 8);

function trendIcon(delta: number) {
  if (delta > 0) return <TrendingUp   className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} />;
  if (delta < 0) return <TrendingDown className="w-4 h-4" style={{ color: 'var(--sem-danger-text)'  }} />;
  return <Minus className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} />;
}

function letterGrade(n: number) {
  if (n >= 93) return 'A';  if (n >= 90) return 'A−';
  if (n >= 87) return 'B+'; if (n >= 83) return 'B';
  if (n >= 80) return 'B−'; if (n >= 77) return 'C+';
  if (n >= 73) return 'C';  if (n >= 70) return 'C−';
  return 'D';
}

const COURSE_GRADES = COURSES.map((c, i) => ({
  course: c,
  numeric: [85, 94, 88, 91, 79][i] ?? 88,
  delta:   [2, -1, 0, 3, -2][i] ?? 0,
}));

const ATTENDANCE_HISTORY = [
  { date: '2026-04-28', status: 'PRESENT' },
  { date: '2026-04-25', status: 'PRESENT' },
  { date: '2026-04-24', status: 'LATE'    },
  { date: '2026-04-23', status: 'PRESENT' },
  { date: '2026-04-22', status: 'ABSENT'  },
  { date: '2026-04-21', status: 'PRESENT' },
  { date: '2026-04-18', status: 'PRESENT' },
  { date: '2026-04-17', status: 'PRESENT' },
  { date: '2026-04-16', status: 'EXCUSED' },
  { date: '2026-04-15', status: 'PRESENT' },
];

const INTEGRITY_FLAGS = [
  { id: '1', type: 'AI', date: '2026-04-10', assignment: 'Physics Essay', probability: 34, riskLevel: 'low', status: 'reviewed', teacherOverride: 'human' },
];

const COUNSELOR_NOTES = [
  { id: '1', date: '2026-03-15', author: 'Ms. Chen (Counselor)', note: 'Jordan is performing well overall. Advised to focus on AP Calculus preparation. Discussed college planning timeline.' },
  { id: '2', date: '2026-02-01', author: 'Ms. Chen (Counselor)', note: 'Brief check-in. No concerns. Student seems engaged and motivated.' },
];

const ACHIEVEMENTS = [
  { id: '1', title: 'Honor Roll',       description: 'Fall Semester 2025',    date: '2026-01-15', icon: '🏆' },
  { id: '2', title: 'Perfect Attendance',description: 'March 2026',           date: '2026-04-01', icon: '⭐' },
  { id: '3', title: 'Top Scorer',        description: 'AP Chemistry Midterm', date: '2026-03-10', icon: '🔬' },
];

export default function ProfilePage() {
  const { user, isLoading } = useSession();
  const [activeTab, setActiveTab] = useState('overview');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--accent)' }} />
      </div>
    );
  }

  const avgGrade    = Math.round(COURSE_GRADES.reduce((s, c) => s + c.numeric, 0) / COURSE_GRADES.length);
  const presentCount = ATTENDANCE_HISTORY.filter(a => a.status === 'PRESENT').length;
  const attRate     = Math.round(presentCount / ATTENDANCE_HISTORY.length * 100);

  async function handleSave(updates: Record<string, string>) {
    if (!user) return;
    await fetch(`/api/users/${user.userId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
  }

  const TABS = [
    { value: 'overview',     label: 'Overview'        },
    { value: 'grades',       label: 'Grades'          },
    { value: 'attendance',   label: 'Attendance'      },
    { value: 'integrity',    label: 'Integrity'       },
    { value: 'counselor',    label: 'Counselor Notes' },
    { value: 'achievements', label: 'Achievements'    },
  ];

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <h1 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--t-text)' }}>
        Student Profile 360°
      </h1>

      {/* Profile card + KPIs */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1">
          {user ? (
            <ProfileCard
              user={{ id: user.userId, firstName: user.firstName, lastName: user.lastName, email: user.email, locale: 'en', timezone: 'America/Chicago' }}
              role={user.roles[0]}
              schoolName="Abraham Lincoln High School"
              editable
              onSave={handleSave}
            />
          ) : (
            <Card>
              <CardContent>
                <div className="flex flex-col items-center gap-2 py-4">
                  <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: 'var(--t-border)' }}>
                    <User className="w-8 h-8" style={{ color: 'var(--t-text-secondary)' }} />
                  </div>
                  <p className="font-semibold" style={{ color: 'var(--t-text)' }}>Jordan Williams</p>
                  <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Grade 11</p>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="md:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'GPA',             value: (avgGrade / 25).toFixed(2), sub: `${avgGrade}% avg`,        icon: <BookOpen      className="w-5 h-5" />, color: 'var(--sem-success-text)' },
            { label: 'Attendance',      value: `${attRate}%`,              sub: `${presentCount}/20 days`, icon: <ClipboardList className="w-5 h-5" />, color: attRate >= 90 ? 'var(--sem-success-text)' : 'var(--sem-warning-text)' },
            { label: 'Integrity Flags', value: INTEGRITY_FLAGS.length,     sub: 'reviewed',               icon: <ShieldAlert   className="w-5 h-5" />, color: INTEGRITY_FLAGS.length > 0 ? 'var(--sem-warning-text)' : 'var(--sem-success-text)' },
            { label: 'Achievements',    value: ACHIEVEMENTS.length,        sub: 'earned',                 icon: <Award         className="w-5 h-5" />, color: '#F5A800' },
          ].map(k => (
            <Card key={k.label}>
              <CardContent>
                <div className="flex items-start gap-2">
                  <span style={{ color: k.color }}>{k.icon}</span>
                  <div>
                    <p className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>{k.value}</p>
                    <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{k.label}</p>
                    <p className="text-xs" style={{ color: k.color }}>{k.sub}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <Tabs.Root value={activeTab} onValueChange={setActiveTab}>
        <Tabs.List className="flex gap-1 border-b overflow-x-auto" style={{ borderColor: 'var(--t-border)' }}>
          {TABS.map(t => (
            <Tabs.Trigger key={t.value} value={t.value}
              className="px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
              style={{
                borderColor: activeTab === t.value ? 'var(--accent)' : 'transparent',
                color: activeTab === t.value ? 'var(--accent)' : 'var(--t-text-secondary)',
              }}>
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* Overview */}
        <Tabs.Content value="overview" className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card>
              <CardHeader><h3 className="font-semibold" style={{ color: 'var(--t-text)' }}>Course Performance</h3></CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {COURSE_GRADES.map(({ course, numeric, delta }) => (
                    <div key={course.id}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm truncate" style={{ color: 'var(--t-text)' }}>{course.title}</span>
                        <div className="flex items-center gap-1">
                          {trendIcon(delta)}
                          <Badge variant={numeric >= 90 ? 'success' : numeric >= 70 ? 'warning' : 'danger'} size="sm">
                            {letterGrade(numeric)}
                          </Badge>
                        </div>
                      </div>
                      <ProgressBar value={numeric} max={100}
                        color={numeric >= 90 ? 'var(--sem-success-text)' : numeric >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)'} />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><h3 className="font-semibold" style={{ color: 'var(--t-text)' }}>Recent Submissions</h3></CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {ASSIGNMENTS.slice(0, 5).map(a => (
                    <div key={a.id} className="flex items-start gap-2 p-2 rounded-lg"
                      style={{ background: 'color-mix(in srgb, var(--t-border) 30%, transparent)' }}>
                      <div className="mt-0.5">
                        {a.status === 'graded'    ? <CheckCircle   className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} /> :
                         a.status === 'submitted' ? <Clock         className="w-4 h-4" style={{ color: 'var(--sem-warning-text)' }} /> :
                         a.status === 'missing'   ? <AlertTriangle className="w-4 h-4" style={{ color: 'var(--sem-danger-text)'  }} /> :
                                                    <Clock         className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>{a.title}</p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{a.courseName}</p>
                      </div>
                      {a.grade !== undefined && (
                        <Badge variant="default" size="sm">{a.grade}/{a.maxGrade}</Badge>
                      )}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </Tabs.Content>

        {/* Grades */}
        <Tabs.Content value="grades" className="pt-4">
          <Card>
            <CardHeader><h3 className="font-semibold" style={{ color: 'var(--t-text)' }}>Grade Detail by Course</h3></CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                      {['Course', 'Numeric', 'Letter', 'Trend', 'HW', 'Quiz', 'Test'].map(h => (
                        <th key={h} className="text-left py-2 px-2 font-medium" style={{ color: 'var(--t-text-secondary)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {COURSE_GRADES.map(({ course, numeric, delta }, i) => (
                      <tr key={course.id} style={{ borderBottom: '1px solid var(--t-border)' }}>
                        <td className="py-2.5 px-2 font-medium" style={{ color: 'var(--t-text)' }}>{course.title}</td>
                        <td className="py-2.5 px-2" style={{ color: 'var(--t-text)' }}>{numeric}%</td>
                        <td className="py-2.5 px-2">
                          <Badge variant={numeric >= 90 ? 'success' : numeric >= 70 ? 'warning' : 'danger'} size="sm">
                            {letterGrade(numeric)}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-2">{trendIcon(delta)}</td>
                        <td className="py-2.5 px-2 text-xs" style={{ color: 'var(--t-text-secondary)' }}>{60 + i * 3}%</td>
                        <td className="py-2.5 px-2 text-xs" style={{ color: 'var(--t-text-secondary)' }}>{75 + i * 2}%</td>
                        <td className="py-2.5 px-2 text-xs" style={{ color: 'var(--t-text-secondary)' }}>{numeric}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* Attendance */}
        <Tabs.Content value="attendance" className="pt-4">
          <div className="grid grid-cols-3 gap-4 mb-4">
            {[
              { label: 'Present',  count: ATTENDANCE_HISTORY.filter(a => a.status === 'PRESENT').length,  color: 'var(--sem-success-text)' },
              { label: 'Absent',   count: ATTENDANCE_HISTORY.filter(a => a.status === 'ABSENT').length,   color: 'var(--sem-danger-text)'  },
              { label: 'Late',     count: ATTENDANCE_HISTORY.filter(a => a.status === 'LATE').length,     color: 'var(--sem-warning-text)' },
            ].map(s => (
              <Card key={s.label}>
                <CardContent>
                  <p className="text-3xl font-bold" style={{ color: s.color }}>{s.count}</p>
                  <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{s.label} days</p>
                </CardContent>
              </Card>
            ))}
          </div>
          <Card>
            <CardHeader><h3 className="font-semibold" style={{ color: 'var(--t-text)' }}>Attendance Log</h3></CardHeader>
            <CardContent>
              <div className="space-y-1.5">
                {ATTENDANCE_HISTORY.map(a => (
                  <div key={a.date} className="flex items-center justify-between py-1.5 border-b" style={{ borderColor: 'var(--t-border)' }}>
                    <span className="text-sm" style={{ color: 'var(--t-text)' }}>
                      {new Date(a.date + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                    </span>
                    <Badge variant={a.status === 'PRESENT' ? 'success' : a.status === 'ABSENT' ? 'danger' : 'warning'} size="sm">
                      {a.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        {/* Integrity */}
        <Tabs.Content value="integrity" className="pt-4">
          <div className="mb-3 p-3 rounded-lg border"
            style={{ borderColor: 'var(--sem-warning-text)', background: 'color-mix(in srgb, var(--sem-warning-text) 8%, transparent)' }}>
            <p className="text-xs" style={{ color: 'var(--sem-warning-text)' }}>
              <AlertTriangle className="inline w-3 h-3 mr-1" />
              Scores are probabilistic estimates, not definitive findings. Review in context.
            </p>
          </div>
          {INTEGRITY_FLAGS.length === 0 ? (
            <div className="text-center py-12">
              <CheckCircle className="w-10 h-10 mx-auto mb-3" style={{ color: 'var(--sem-success-text)' }} />
              <p className="font-medium" style={{ color: 'var(--t-text)' }}>No integrity flags on record</p>
            </div>
          ) : (
            <div className="space-y-3">
              {INTEGRITY_FLAGS.map(flag => (
                <Card key={flag.id}>
                  <CardContent>
                    <div className="flex items-start gap-3">
                      <ShieldAlert className="w-5 h-5 mt-0.5" style={{ color: 'var(--sem-warning-text)' }} />
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant={flag.riskLevel === 'high' ? 'danger' : flag.riskLevel === 'medium' ? 'warning' : 'success'} size="sm">
                            {flag.type} — {flag.riskLevel} risk
                          </Badge>
                          <Badge variant="default" size="sm">{flag.status}</Badge>
                        </div>
                        <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{flag.assignment}</p>
                        <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                          {new Date(flag.date + 'T12:00').toLocaleDateString()} · AI probability: {flag.probability}%
                        </p>
                        {flag.teacherOverride && (
                          <p className="text-xs mt-1" style={{ color: 'var(--sem-success-text)' }}>
                            Teacher reviewed: marked as {flag.teacherOverride}
                          </p>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </Tabs.Content>

        {/* Counselor Notes */}
        <Tabs.Content value="counselor" className="pt-4">
          <div className="space-y-3">
            {COUNSELOR_NOTES.map(n => (
              <Card key={n.id}>
                <CardContent>
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: 'var(--accent)', color: '#fff' }}>
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{n.author}</p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                          {new Date(n.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                      <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{n.note}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Tabs.Content>

        {/* Achievements */}
        <Tabs.Content value="achievements" className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {ACHIEVEMENTS.map(a => (
              <Card key={a.id}>
                <CardContent>
                  <div className="text-center py-3">
                    <div className="text-4xl mb-2">{a.icon}</div>
                    <p className="font-semibold" style={{ color: 'var(--t-text)' }}>{a.title}</p>
                    <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>{a.description}</p>
                    <p className="text-xs mt-1" style={{ color: 'var(--t-text-secondary)' }}>
                      {new Date(a.date + 'T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
