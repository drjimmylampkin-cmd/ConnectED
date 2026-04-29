'use client';

import { useState } from 'react';
import {
  Users, BookOpen, Calendar, Mail, Phone, TrendingUp,
  ChevronDown, CheckCircle, XCircle, Clock, MessageSquare,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData, courseGrades } from '@/lib/data/generators';

export default function ParentPage() {
  const [selectedChild, setSelectedChild] = useState(0);
  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});

  const children = mockData.parentChildren;
  const child = children[selectedChild];

  const childCourses = mockData.courses.slice(0, 5);
  const childAssignments = mockData.assignments.slice(0, 6);
  const avgGrade = Math.round(Object.values(courseGrades).slice(0, 5).reduce((s, v) => s + v, 0) / 5);

  const attendanceData = [
    { date: '2026-04-11', status: 'present' },
    { date: '2026-04-10', status: 'present' },
    { date: '2026-04-09', status: 'tardy' },
    { date: '2026-04-08', status: 'present' },
    { date: '2026-04-07', status: 'absent' },
    { date: '2026-04-04', status: 'present' },
    { date: '2026-04-03', status: 'present' },
    { date: '2026-04-02', status: 'present' },
    { date: '2026-04-01', status: 'present' },
    { date: '2026-03-31', status: 'present' },
  ];

  const presentCount = attendanceData.filter(a => a.status === 'present').length;
  const absentCount = attendanceData.filter(a => a.status === 'absent').length;
  const tardyCount = attendanceData.filter(a => a.status === 'tardy').length;

  const toggleOriginal = (id: string) => {
    setShowOriginal(prev => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <section aria-labelledby="parent-heading">
          <h1 id="parent-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Users className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Family View
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>Monitor your children's academic progress</p>
        </section>

        <div className="flex items-center gap-2" role="radiogroup" aria-label="Select child">
          {children.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setSelectedChild(i)}
              role="radio"
              aria-checked={selectedChild === i}
              className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
              style={{
                background: selectedChild === i ? 'var(--accent)' : 'var(--t-surface)',
                color: selectedChild === i ? '#ffffff' : 'var(--t-text-secondary)',
                border: selectedChild === i ? '1px solid var(--accent)' : '1px solid var(--t-border)',
              }}
            >
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: selectedChild === i ? 'rgba(255,255,255,0.2)' : 'var(--accent-light)', color: selectedChild === i ? '#ffffff' : 'var(--accent)' }} aria-hidden="true">
                {c.avatar}
              </div>
              {c.firstName}
            </button>
          ))}
        </div>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-lg" style={{ background: 'var(--accent)' }} aria-hidden="true">
            {child.avatar}
          </div>
          <div>
            <h2 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{child.firstName} {child.lastName}</h2>
            <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{child.grade} Grade · Lincoln Park High School</p>
          </div>
          <div className="ml-auto text-right hidden sm:block">
            <div className="text-2xl font-bold" style={{ color: 'var(--accent)' }}>{avgGrade}%</div>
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
              {childCourses.map(c => {
                const grade = courseGrades[c.id] || 85;
                return (
                  <div key={c.id} className="flex items-center justify-between px-5 py-3.5" role="listitem">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: c.color }} aria-hidden="true">
                        {c.subject.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{c.title}</div>
                        <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{c.teacherName} · Period {c.period}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold" style={{ color: grade >= 90 ? 'var(--sem-success-text)' : grade >= 80 ? 'var(--accent)' : grade >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)' }}>{grade}%</div>
                      <a
                        href={`mailto:${mockData.teachers.find(t => t.id === c.teacherId)?.email ?? 'teacher@cps.edu'}`}
                        className="text-xs hover:underline flex items-center gap-1"
                        style={{ color: 'var(--accent)' }}
                        aria-label={`Contact teacher for ${c.title}`}
                      >
                        <Mail className="w-3 h-3" aria-hidden="true" />
                        Contact
                      </a>
                    </div>
                  </div>
                );
              })}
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
              {attendanceData.map((a, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3" role="listitem">
                  <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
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
              {mockData.messageThreads.map(thread => (
                <div key={thread.id} className="p-5">
                  <div className="text-sm font-semibold mb-3" style={{ color: 'var(--t-text)' }}>{thread.subject}</div>
                  <div className="space-y-3">
                    {thread.messages.map(msg => (
                      <div key={msg.id} className={`p-3 rounded-lg text-sm ${msg.senderId.startsWith('student') ? 'ml-4' : 'mr-4'}`}
                        style={{ background: msg.senderId.startsWith('student') ? 'var(--accent-light)' : 'var(--t-surface-alt)' }}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-xs" style={{ color: 'var(--t-text)' }}>{msg.senderName}</span>
                          <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{new Date(msg.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                        </div>
                        <p style={{ color: 'var(--t-text-secondary)' }}>
                          {showOriginal[msg.id] ? msg.content : (msg.translatedContent || msg.content)}
                        </p>
                        {msg.translatedContent && (
                          <button
                            onClick={() => toggleOriginal(msg.id)}
                            className="text-xs hover:underline mt-1 flex items-center gap-1"
                            style={{ color: 'var(--accent)' }}
                            aria-label={showOriginal[msg.id] ? 'Show translated version' : 'Show original version'}
                          >
                            {showOriginal[msg.id] ? 'Show translated' : 'Show original'}
                            <Badge variant="info" className="ml-1">Translated</Badge>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
