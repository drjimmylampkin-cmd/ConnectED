'use client';

import { useState, useEffect } from 'react';
import {
  Users, BookOpen, Mail, CheckCircle, XCircle, Clock,
  MessageSquare, Loader2,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Alert } from '@/components/ui/Alert';
import { useSession } from '@/components/auth/SessionProvider';

// ── Types ────────────────────────────────────────────────────────────────────

interface ApiCourse {
  id: string; code: string; title: string; subject: string; room: string | null;
}

interface ApiGradeCourse {
  course: ApiCourse;
  numeric: number;
  letter: string;
}

interface ApiThread {
  id: string;
  subject: string;
  messages: Array<{
    id: string; senderId: string; senderName: string;
    body: string; createdAt: string;
  }>;
  unreadCount: number;
}

interface AttendanceRecord {
  date: string;
  status: string;
}

const SUBJECT_COLORS: Record<string, string> = {
  Mathematics: '#4f46e5', English: '#0891b2', Science: '#059669',
  History: '#d97706', Spanish: '#7c3aed', Language: '#7c3aed',
};

function subjectColor(subject: string): string {
  return SUBJECT_COLORS[subject] ?? '#6366f1';
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function ParentPage() {
  const { user } = useSession();

  const [gradeCourses,     setGradeCourses]     = useState<ApiGradeCourse[]>([]);
  const [threads,          setThreads]          = useState<ApiThread[]>([]);
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [overallPct,       setOverallPct]       = useState<number | null>(null);
  const [loading,          setLoading]          = useState(true);
  const [error,            setError]            = useState<string | null>(null);
  const [showOriginal,     setShowOriginal]     = useState<Record<string, boolean>>({});

  useEffect(() => {
    Promise.all([
      fetch('/api/grades').then(r => r.ok ? r.json() : Promise.reject('grades')),
      fetch('/api/messages').then(r => r.ok ? r.json() : Promise.reject('messages')),
      fetch('/api/attendance').then(r => r.ok ? r.json() : Promise.reject('attendance')),
    ])
      .then(([gradesD, msgD, attD]) => {
        if (gradesD.ok) {
          setGradeCourses(gradesD.data.courses ?? []);
          setOverallPct(gradesD.data.overallNumeric ?? null);
        }
        if (msgD.ok) setThreads(msgD.data.threads ?? []);
        if (attD.ok) {
          const records: AttendanceRecord[] = (attD.data.records ?? []).map(
            (r: { date: string; status: string }) => ({
              date:   r.date,
              status: r.status.toLowerCase(),
            })
          );
          setAttendanceHistory(records);
        }
      })
      .catch(() => setError('Some data failed to load.'))
      .finally(() => setLoading(false));
  }, []);

  const presentCount = attendanceHistory.filter(a => a.status === 'present').length;
  const absentCount  = attendanceHistory.filter(a => a.status === 'absent').length;
  const tardyCount   = attendanceHistory.filter(a => a.status === 'tardy').length;

  const childName    = user ? `${user.firstName} ${user.lastName}'s Child` : 'Student';
  const avgGrade     = overallPct ? Math.round(overallPct) : null;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <section aria-labelledby="parent-heading">
          <h1 id="parent-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Users className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Family View
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>Monitor your child's academic progress</p>
        </section>
      </div>

      {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} aria-label="Loading" />
        </div>
      ) : (
        <>
          <Card className="p-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ background: 'var(--accent)' }} aria-hidden="true">
                {user ? `${user.firstName[0]}${user.lastName[0]}` : '?'}
              </div>
              <div>
                <h2 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{childName}</h2>
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Lincoln Park High School</p>
              </div>
              <div className="ml-auto text-right hidden sm:block">
                <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>{avgGrade ? `${avgGrade}%` : '—'}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Overall Average</div>
              </div>
            </div>
          </Card>

          <Tabs.Root defaultValue="grades" className="space-y-4">
            <Tabs.List className="flex gap-1 rounded-lg p-1 overflow-x-auto" style={{ background: 'var(--t-tab-bg)' }} aria-label="Parent view tabs">
              {[{ v: 'grades', l: 'Grades' }, { v: 'attendance', l: 'Attendance' }, { v: 'messages', l: 'Messages' }].map(({ v, l }) => (
                <Tabs.Trigger key={v} value={v} className="flex-1 min-w-[80px] px-3 py-2 text-sm font-medium rounded-md transition-all whitespace-nowrap data-[state=active]:font-semibold" style={{ color: 'var(--t-text-muted)' }}>
                  {l}
                </Tabs.Trigger>
              ))}
            </Tabs.List>

            <Tabs.Content value="grades">
              <Card>
                <CardHeader>
                  <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Course Grades</h2>
                </CardHeader>
                <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list" aria-label="Course grades">
                  {gradeCourses.length === 0 && (
                    <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No grades available.</p>
                  )}
                  {gradeCourses.map(gc => (
                    <div key={gc.course.id} className="flex items-center justify-between px-5 py-3.5" role="listitem">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: subjectColor(gc.course.subject) }} aria-hidden="true">
                          {gc.course.subject.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{gc.course.title}</div>
                          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{gc.course.code}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold" style={{ color: gc.numeric >= 90 ? 'var(--sem-success-text)' : gc.numeric >= 80 ? 'var(--accent)' : gc.numeric >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)' }}>
                          {gc.letter} ({Math.round(gc.numeric)}%)
                        </div>
                        <a
                          href="mailto:teacher@cps.edu"
                          className="text-xs hover:underline flex items-center gap-1"
                          style={{ color: 'var(--accent)' }}
                          aria-label={`Contact teacher for ${gc.course.title}`}
                        >
                          <Mail className="w-3 h-3" aria-hidden="true" />
                          Contact
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </Tabs.Content>

            <Tabs.Content value="attendance">
              <div className="grid sm:grid-cols-3 gap-3 mb-4">
                <Card className="p-4 text-center">
                  <CheckCircle className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
                  <div className="text-2xl font-bold" style={{ color: 'var(--sem-success-text)' }}>{presentCount}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Present</div>
                </Card>
                <Card className="p-4 text-center">
                  <XCircle className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--sem-danger-text)' }} aria-hidden="true" />
                  <div className="text-2xl font-bold" style={{ color: 'var(--sem-danger-text)' }}>{absentCount}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Absent</div>
                </Card>
                <Card className="p-4 text-center">
                  <Clock className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
                  <div className="text-2xl font-bold" style={{ color: 'var(--sem-warning-text)' }}>{tardyCount}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Tardy</div>
                </Card>
              </div>
              <Card>
                <CardHeader>
                  <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Recent Attendance</h2>
                </CardHeader>
                <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list" aria-label="Attendance records">
                  {attendanceHistory.length === 0 && (
                    <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No attendance records found.</p>
                  )}
                  {attendanceHistory.map((a, i) => (
                    <div key={i} className="flex items-center justify-between px-5 py-3" role="listitem">
                      <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                        {new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                      </span>
                      <Badge variant={a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : 'warning'}>{a.status}</Badge>
                    </div>
                  ))}
                </div>
              </Card>
            </Tabs.Content>

            <Tabs.Content value="messages">
              <Card>
                <CardHeader>
                  <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                    <MessageSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                    Message Threads
                  </h2>
                </CardHeader>
                <div className="divide-y" style={{ borderColor: 'var(--t-border)' }}>
                  {threads.length === 0 && (
                    <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No messages.</p>
                  )}
                  {threads.map(thread => (
                    <div key={thread.id} className="p-5">
                      <div className="flex items-center justify-between mb-3">
                        <div className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{thread.subject}</div>
                        {thread.unreadCount > 0 && <Badge variant="primary">{thread.unreadCount} new</Badge>}
                      </div>
                      <div className="space-y-3">
                        {thread.messages.map(msg => (
                          <div key={msg.id}
                            className={`p-3 rounded-lg text-sm ${msg.senderId.startsWith('00000000-0000-0000-0000-000000000001') ? 'ml-4' : 'mr-4'}`}
                            style={{ background: msg.senderId.startsWith('00000000-0000-0000-0000-000000000001') ? 'var(--accent-light)' : 'var(--t-surface-alt)' }}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="font-medium text-xs" style={{ color: 'var(--t-text)' }}>{msg.senderName}</span>
                              <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                                {new Date(msg.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                              </span>
                            </div>
                            <p style={{ color: 'var(--t-text-secondary)' }}>{msg.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </Tabs.Content>
          </Tabs.Root>
        </>
      )}
    </div>
  );
}
