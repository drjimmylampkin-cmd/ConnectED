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
        <h1 id="teacher-heading" className="text-xl md:text-2xl font-bold text-gray-900">Teacher Dashboard</h1>
        <p className="text-gray-500 text-sm mt-0.5">{mockData.currentTeacher.firstName} {mockData.currentTeacher.lastName} · Lincoln Park High School</p>
      </section>

      <section aria-label="Class selector" className="flex gap-2 overflow-x-auto pb-1">
        {mockData.courses.slice(0, 4).map(c => (
          <button
            key={c.id}
            onClick={() => { setSelectedClass(c.id); setGradingAssignment(null); }}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors border ${
              selectedClass === c.id ? 'bg-cps-blue text-white border-cps-blue' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
            }`}
            aria-pressed={selectedClass === c.id}
          >
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.color }} aria-hidden="true" />
            {c.title}
          </button>
        ))}
      </section>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4 text-center">
          <Users className="w-5 h-5 mx-auto text-cps-blue mb-1" aria-hidden="true" />
          <div className="text-2xl font-bold">{currentClass.enrolledCount}</div>
          <div className="text-xs text-gray-500">Students</div>
        </Card>
        <Card className="p-4 text-center">
          <AlertCircle className="w-5 h-5 mx-auto text-orange-500 mb-1" aria-hidden="true" />
          <div className="text-2xl font-bold">{pendingReview.length}</div>
          <div className="text-xs text-gray-500">Pending Review</div>
        </Card>
        <Card className="p-4 text-center">
          <CheckCircle className="w-5 h-5 mx-auto text-green-500 mb-1" aria-hidden="true" />
          <div className="text-2xl font-bold">{graded.length}</div>
          <div className="text-xs text-gray-500">Graded</div>
        </Card>
        <Card className="p-4 text-center">
          <Star className="w-5 h-5 mx-auto text-cps-gold mb-1" aria-hidden="true" />
          <div className="text-2xl font-bold">{courseGrades[selectedClass] || 85}%</div>
          <div className="text-xs text-gray-500">Class Average</div>
        </Card>
      </div>

      <Tabs.Root defaultValue="submissions" className="space-y-4">
        <Tabs.List className="flex gap-1 bg-gray-100 rounded-lg p-1" aria-label="Teacher tabs">
          <Tabs.Trigger value="submissions" className="flex-1 px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all">
            Submissions
          </Tabs.Trigger>
          <Tabs.Trigger value="grading" className="flex-1 px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all">
            Grading Studio
          </Tabs.Trigger>
          <Tabs.Trigger value="roster" className="flex-1 px-3 py-2 text-sm font-medium rounded-md data-[state=active]:bg-white data-[state=active]:shadow-sm data-[state=active]:text-cps-blue text-gray-500 transition-all">
            Roster
          </Tabs.Trigger>
        </Tabs.List>

        <Tabs.Content value="submissions">
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-cps-blue" aria-hidden="true" />
                Recent Submissions
              </h2>
            </CardHeader>
            <div className="divide-y divide-gray-50" role="list">
              {classAssignments.filter(a => a.status === 'submitted' || a.status === 'graded').map(a => (
                <div key={a.id} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors" role="listitem">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-500" aria-hidden="true">
                      {mockData.students[0].avatar}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{a.title}</div>
                      <div className="text-xs text-gray-500">by {mockData.students[0].firstName} {mockData.students[0].lastName} · {a.type}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {a.turnitinScore !== undefined && (
                      <div className="flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-gray-400" aria-hidden="true" />
                        <span className={`text-xs font-medium ${a.turnitinScore > 25 ? 'text-red-500' : a.turnitinScore > 15 ? 'text-yellow-500' : 'text-green-500'}`}>
                          {a.turnitinScore}%
                        </span>
                      </div>
                    )}
                    <Badge variant={a.status === 'submitted' ? 'warning' : 'success'}>{a.status}</Badge>
                    {a.status === 'submitted' && (
                      <button
                        onClick={() => setGradingAssignment(a.id)}
                        className="text-xs px-2.5 py-1 bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors"
                      >
                        Grade
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {classAssignments.filter(a => a.status === 'submitted' || a.status === 'graded').length === 0 && (
                <div className="px-5 py-8 text-center text-gray-400 text-sm">No submissions yet.</div>
              )}
            </div>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="grading">
          <Card>
            <CardContent>
              <div className="space-y-4">
                <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cps-blue" aria-hidden="true" />
                  Grading Studio
                </h2>
                {gradingAssignment ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <p className="text-sm text-gray-700">
                        Student submission content would appear here. This is a mock of the grading interface.
                      </p>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="grade-input" className="block text-sm font-medium text-gray-700 mb-1">Grade</label>
                        <input
                          id="grade-input"
                          type="number"
                          min={0}
                          max={100}
                          value={gradeInput}
                          onChange={e => setGradeInput(e.target.value)}
                          placeholder="0–100"
                          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cps-blue/20"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Turnitin Score</label>
                        <div className="flex items-center gap-2 py-2">
                          <ShieldCheck className="w-4 h-4 text-green-500" aria-hidden="true" />
                          <span className="text-sm text-green-600">12% similarity</span>
                        </div>
                      </div>
                    </div>
                    <div>
                      <label htmlFor="feedback-input" className="block text-sm font-medium text-gray-700 mb-1">
                        <MessageSquare className="w-3.5 h-3.5 inline mr-1" aria-hidden="true" />
                        Feedback
                      </label>
                      <textarea
                        id="feedback-input"
                        value={feedbackText}
                        onChange={e => setFeedbackText(e.target.value)}
                        rows={4}
                        className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cps-blue/20 resize-none"
                        placeholder="Enter feedback for the student..."
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => setGradingAssignment(null)}
                        className="px-4 py-2 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => { setGradingAssignment(null); setGradeInput(''); setFeedbackText(''); }}
                        className="px-4 py-2 text-sm bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors"
                      >
                        Submit Grade
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500 text-sm py-4">Select a submission from the Submissions tab to begin grading.</p>
                )}
              </div>
            </CardContent>
          </Card>
        </Tabs.Content>

        <Tabs.Content value="roster">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-gray-900">Class Roster</h2>
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" aria-hidden="true" />
                  <input
                    type="search"
                    placeholder="Search students..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-cps-blue/20"
                    aria-label="Search students"
                  />
                </div>
              </div>
            </CardHeader>
            <div className="divide-y divide-gray-50" role="list" aria-label="Students">
              {mockData.students.slice(0, 8).map(s => (
                <div key={s.id} className="flex items-center justify-between px-5 py-3" role="listitem">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-cps-blue/10 flex items-center justify-center text-cps-blue text-xs font-bold" aria-hidden="true">
                      {s.avatar}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-gray-900">{s.firstName} {s.lastName}</div>
                      <div className="text-xs text-gray-500">{s.email}</div>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-gray-700">{Math.round(s.gpa * 25)}%</div>
                </div>
              ))}
            </div>
          </Card>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
