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
          <h1 id="parent-heading" className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Users className="w-6 h-6 text-cps-blue" aria-hidden="true" />
            Family View
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Monitor your children's academic progress</p>
        </section>

        <div className="flex items-center gap-2" role="radiogroup" aria-label="Select child">
          {children.map((c, i) => (
            <button
              key={c.id}
              onClick={() => setSelectedChild(i)}
              role="radio"
              aria-checked={selectedChild === i}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors ${
                selectedChild === i ? 'bg-cps-blue text-white border-cps-blue' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${selectedChild === i ? 'bg-white/20 text-white' : 'bg-cps-blue/10 text-cps-blue'}`} aria-hidden="true">
                {c.avatar}
              </div>
              {c.firstName}
            </button>
          ))}
        </div>
      </div>

      <Card className="p-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-cps-blue flex items-center justify-center text-white font-bold text-lg" aria-hidden="true">
            {child.avatar}
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">{child.firstName} {child.lastName}</h2>
            <p className="text-sm text-gray-500">{child.grade} Grade · Lincoln Park High School</p>
          </div>
          <div className="ml-auto text-right hidden sm:block">
            <div className="text-2xl font-bold text-cps-blue">{avgGrade}%</div>
            <div className="text-xs text-gray-400">Overall Average</div>
          </div>
        </div>
      </Card>

      <Tabs.Root defaultValue="grades" className="space-y-4">
        <Tabs.List className="flex gap-1 bg-gray-100 rounded-lg p-1 overflow-x-auto" aria-label="Parent view tabs">
          <Tabs.Trigger value="grades" className="flex-1 min-w-[80px] px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all whitespace-nowrap">
            Grades
          </Tabs.Trigger>
          <Tabs.Trigger value="attendance" className="flex-1 min-w-[80px] px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all whitespace-nowrap">
            Attendance
          </Tabs.Trigger>
          <Tabs.Trigger value="messages" className="flex-1 min-w-[80px] px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all whitespace-nowrap">
            Messages
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="grades">
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-gray-900">Course Grades</h2>
            </CardHeader>
            <div className="divide-y divide-gray-50" role="list" aria-label="Course grades">
              {childCourses.map(c => {
                const grade = courseGrades[c.id] || 85;
                return (
                  <div key={c.id} className="flex items-center justify-between px-5 py-3.5" role="listitem">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold" style={{ backgroundColor: c.color }} aria-hidden="true">
                        {c.subject.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="text-sm font-medium text-gray-900">{c.title}</div>
                        <div className="text-xs text-gray-500">{c.teacherName} · Period {c.period}</div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-lg font-bold ${grade >= 90 ? 'text-green-600' : grade >= 80 ? 'text-blue-600' : grade >= 70 ? 'text-yellow-600' : 'text-red-600'}`}>{grade}%</div>
                      <button className="text-xs text-cps-blue hover:underline flex items-center gap-1">
                        <Mail className="w-3 h-3" aria-hidden="true" />
                        Contact
                      </button>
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
              <CheckCircle className="w-5 h-5 mx-auto text-green-500 mb-1" aria-hidden="true" />
              <div className="text-2xl font-bold text-green-600">{presentCount}</div>
              <div className="text-xs text-gray-500">Present</div>
            </Card>
            <Card className="p-4 text-center">
              <XCircle className="w-5 h-5 mx-auto text-red-500 mb-1" aria-hidden="true" />
              <div className="text-2xl font-bold text-red-600">{absentCount}</div>
              <div className="text-xs text-gray-500">Absent</div>
            </Card>
            <Card className="p-4 text-center">
              <Clock className="w-5 h-5 mx-auto text-yellow-500 mb-1" aria-hidden="true" />
              <div className="text-2xl font-bold text-yellow-600">{tardyCount}</div>
              <div className="text-xs text-gray-500">Tardy</div>
            </Card>
          </div>
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-gray-900">Recent Attendance</h2>
            </CardHeader>
            <div className="divide-y divide-gray-50" role="list" aria-label="Attendance records">
              {attendanceData.map((a, i) => (
                <div key={i} className="flex items-center justify-between px-5 py-3" role="listitem">
                  <span className="text-sm text-gray-700">{new Date(a.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                  <Badge variant={a.status === 'present' ? 'success' : a.status === 'absent' ? 'danger' : 'warning'}>{a.status}</Badge>
                </div>
              ))}
            </div>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="messages">
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-cps-blue" aria-hidden="true" />
                Message Threads
              </h2>
            </CardHeader>
            <div className="divide-y divide-gray-50">
              {mockData.messageThreads.map(thread => (
                <div key={thread.id} className="p-5">
                  <div className="text-sm font-semibold text-gray-900 mb-3">{thread.subject}</div>
                  <div className="space-y-3">
                    {thread.messages.map(msg => (
                      <div key={msg.id} className={`p-3 rounded-lg text-sm ${msg.senderId.startsWith('student') ? 'bg-cps-blue/5 ml-4' : 'bg-gray-50 mr-4'}`}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-medium text-gray-900 text-xs">{msg.senderName}</span>
                          <span className="text-xs text-gray-400">{new Date(msg.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-gray-700">
                          {showOriginal[msg.id] ? msg.content : (msg.translatedContent || msg.content)}
                        </p>
                        {msg.translatedContent && (
                          <button
                            onClick={() => toggleOriginal(msg.id)}
                            className="text-xs text-cps-blue hover:underline mt-1 flex items-center gap-1"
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
