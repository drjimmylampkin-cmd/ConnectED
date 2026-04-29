'use client';

import { useState } from 'react';
import {
  BookOpen, Users, ClipboardList, CheckCircle, AlertCircle,
  Star, Search, FileText, MessageSquare, ShieldCheck,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData, courseGrades } from '@/lib/data/generators';

export default function TeacherPage() {
  const [selectedClass, setSelectedClass] = useState(mockData.courses[0].id);
  const [gradingAssignment, setGradingAssignment] = useState<string | null>(null);
  const [feedbackText, setFeedbackText] = useState('');
  const [gradeInput, setGradeInput] = useState('');

  const currentClass = mockData.courses.find(c => c.id === selectedClass)!;
  const classAssignments = mockData.assignments.filter(a => a.courseId === selectedClass);
  const pendingReview = classAssignments.filter(a => a.status === 'submitted');
  const graded = classAssignments.filter(a => a.status === 'graded');

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <section aria-labelledby="teacher-heading">
        <h1 id="teacher-heading" className="text-xl md:text-2xl font-bold" style={{ color: 'var(--t-text)' }}>Teacher Dashboard</h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>{mockData.currentTeacher.firstName} {mockData.currentTeacher.lastName} · Lincoln Park High School</p>
      </section>

      <section aria-label="Class selector" className="flex gap-2 overflow-x-auto pb-1">
        {mockData.courses.slice(0, 4).map(c => (
          <button
            key={c.id}
            onClick={() => { setSelectedClass(c.id); setGradingAssignment(null); }}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors"
            style={{
              background: selectedClass === c.id ? 'var(--accent)' : 'var(--t-surface)',
              color: selectedClass === c.id ? '#ffffff' : 'var(--t-text-secondary)',
              border: selectedClass === c.id ? '1px solid var(--accent)' : '1px solid var(--t-border)',
            }}
            aria-pressed={selectedClass === c.id}
          >
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" />
            {c.title}
          </button>
        ))}
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 text-center">
          <Users className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{currentClass.enrolledCount}</div>
          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Students</div>
        </Card>
        <Card className="p-4 text-center">
          <AlertCircle className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--sem-warning-text)' }} aria-hidden="true" />
          <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{pendingReview.length}</div>
          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Pending Review</div>
        </Card>
        <Card className="p-4 text-center">
          <CheckCircle className="w-5 h-5 mx-auto mb-1" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
          <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{graded.length}</div>
          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Graded</div>
        </Card>
        <Card className="p-4 text-center">
          <Star className="w-5 h-5 mx-auto text-cps-gold mb-1" aria-hidden="true" />
          <div className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>{courseGrades[selectedClass] || 85}%</div>
          <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Class Average</div>
        </Card>
      </div>

      <Tabs.Root defaultValue="submissions" className="space-y-4">
        <Tabs.List className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--t-tab-bg)' }} aria-label="Teacher tabs">
          {['submissions', 'grading', 'roster'].map(val => (
            <Tabs.Trigger key={val} value={val} className="flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold" style={{ '--tab-active-bg': 'var(--t-tab-active-bg)', '--tab-active-shadow': 'var(--t-tab-active-shadow)' } as React.CSSProperties}
            >
              <span className="data-[state=active]:hidden" style={{ color: 'var(--t-text-muted)' }}></span>
              {val === 'submissions' ? 'Submissions' : val === 'grading' ? 'Grading Studio' : 'Roster'}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="submissions">
          <Card>
            <CardHeader>
              <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                <ClipboardList className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                Recent Submissions
              </h2>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list">
              {classAssignments.filter(a => a.status === 'submitted' || a.status === 'graded').map(a => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3.5 transition-colors"
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}
                  role="listitem">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-secondary)' }} aria-hidden="true">
                      {mockData.students[0].avatar}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>{a.title}</div>
                      <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>by {mockData.students[0].firstName} {mockData.students[0].lastName} · {a.type}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {a.turnitinScore !== undefined && (
                      <div className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
                        <span className="text-xs font-medium" style={{ color: a.turnitinScore > 25 ? 'var(--sem-danger-text)' : a.turnitinScore > 15 ? 'var(--sem-warning-text)' : 'var(--sem-success-text)' }}>
                          {a.turnitinScore}%
                        </span>
                      </div>
                    )}
                    <Badge variant={a.status === 'submitted' ? 'warning' : 'success'}>{a.status}</Badge>
                    {a.status === 'submitted' && (
                      <button
                        onClick={() => setGradingAssignment(a.id)}
                        className="text-xs px-2.5 py-1 text-white rounded-lg transition-colors"
                        style={{ background: 'var(--accent)' }}
                      >
                        Grade
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {classAssignments.filter(a => a.status === 'submitted' || a.status === 'graded').length === 0 && (
                <div className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No submissions yet.</div>
              )}
            </div>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="grading">
          <Card>
            <CardContent>
              <div className="space-y-4">
                <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
                  <FileText className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  Grading Studio
                </h2>
                {gradingAssignment ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg" style={{ background: 'var(--t-surface-alt)' }}>
                      <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                        Student submission content would appear here. This is a mock of the grading interface.
                      </p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="grade-input" className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Grade</label>
                        <input
                          id="grade-input"
                          type="number"
                          min={0}
                          max={100}
                          value={gradeInput}
                          onChange={e => setGradeInput(e.target.value)}
                          placeholder="0–100"
                          className="themed-input w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2"
                          style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Turnitin Score</label>
                        <div className="flex items-center gap-2 py-2">
                          <ShieldCheck className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
                          <span className="text-sm" style={{ color: 'var(--sem-success-text)' }}>12% similarity</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="feedback-input" className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>
                        <MessageSquare className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
                        Feedback
                      </label>
                      <textarea
                        id="feedback-input"
                        value={feedbackText}
                        onChange={e => setFeedbackText(e.target.value)}
                        rows={4}
                        className="themed-input w-full rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 resize-none"
                        style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                        placeholder="Enter feedback for the student..."
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setGradingAssignment(null)}
                        className="px-4 py-2 text-sm rounded-lg transition-colors"
                        style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => {
                          const gradeValue = Number(gradeInput);
                          if (gradeInput && (isNaN(gradeValue) || gradeValue < 0 || gradeValue > 100)) return;
                          setGradingAssignment(null);
                          setGradeInput('');
                          setFeedbackText('');
                        }}
                        className="px-4 py-2 text-sm text-white rounded-lg transition-colors"
                        style={{ background: 'var(--accent)' }}
                        aria-label="Submit grade"
                      >
                        Submit Grade
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm py-4" style={{ color: 'var(--t-text-secondary)' }}>Select a submission from the Submissions tab to begin grading.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="roster">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Class Roster</h2>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Search students..."
                    className="themed-input pl-8 pr-3 py-1.5 text-xs rounded-lg focus:outline-none focus:ring-2"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                    aria-label="Search students"
                  />
                </div>
              </div>
            </CardHeader>
            <div className="divide-y" style={{ borderColor: 'var(--t-border)' }} role="list" aria-label="Students">
              {mockData.students.slice(0, 8).map(s => (
                <div key={s.id} className="flex items-center justify-between px-5 py-3" role="listitem">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'var(--accent-light)', color: 'var(--accent)' }} aria-hidden="true">
                      {s.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.firstName} {s.lastName}</div>
                      <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{s.email}</div>
                    </div>
                  </div>
                  <div className="text-sm font-semibold" style={{ color: 'var(--t-text-secondary)' }}>{Math.round(s.gpa * 25)}%</div>
                </div>
              ))}
            </div>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
