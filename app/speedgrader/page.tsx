'use client';

import { useState, useCallback } from 'react';
import {
  ChevronLeft, ChevronRight, CheckCircle, Clock, AlertTriangle,
  Save, MessageSquare, Filter, Download,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData } from '@/lib/data/generators';

interface GradeCell {
  studentId: string;
  assignmentId: string;
  score: number | null;
  status: 'graded' | 'submitted' | 'missing' | 'pending';
  feedback: string;
  isDirty: boolean;
}

function letterGrade(n: number | null): string {
  if (n === null) return '—';
  if (n >= 93) return 'A';  if (n >= 90) return 'A−';
  if (n >= 87) return 'B+'; if (n >= 83) return 'B';
  if (n >= 80) return 'B−'; if (n >= 77) return 'C+';
  if (n >= 73) return 'C';  return 'D';
}

function gradeColor(pct: number | null): string {
  if (pct === null) return 'var(--t-text-secondary)';
  if (pct >= 90) return 'var(--sem-success-text)';
  if (pct >= 70) return 'var(--sem-warning-text)';
  return 'var(--sem-danger-text)';
}

export default function SpeedGraderPage() {
  const courses     = mockData.courses.slice(0, 4);
  const assignments = mockData.assignments.slice(0, 6);
  const students    = mockData.students.slice(0, 15);

  const [selectedCourse, setSelectedCourse]   = useState(courses[0].id);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [filterStatus, setFilterStatus]       = useState<'all' | 'ungraded' | 'submitted'>('all');
  const [saved, setSaved]                     = useState(false);

  // Initialize grade grid
  const [grades, setGrades] = useState<Record<string, GradeCell>>(() => {
    const init: Record<string, GradeCell> = {};
    students.forEach(s => {
      assignments.forEach(a => {
        const key = `${s.id}::${a.id}`;
        const seed = (s.id.charCodeAt(0) + a.id.charCodeAt(0)) % 3;
        init[key] = {
          studentId: s.id,
          assignmentId: a.id,
          score: seed === 0 ? Math.round(60 + Math.random() * 35) : null,
          status: seed === 0 ? 'graded' : seed === 1 ? 'submitted' : 'missing',
          feedback: '',
          isDirty: false,
        };
      });
    });
    return init;
  });

  const [selectedCell, setSelectedCell] = useState<string | null>(null);

  function setScore(key: string, score: number | null) {
    setSaved(false);
    setGrades(prev => ({
      ...prev,
      [key]: { ...prev[key], score, status: score !== null ? 'graded' : prev[key].status, isDirty: true },
    }));
  }

  function setFeedback(key: string, feedback: string) {
    setSaved(false);
    setGrades(prev => ({ ...prev, [key]: { ...prev[key], feedback, isDirty: true } }));
  }

  function saveAll() {
    // In production: POST to /api/grades with dirty cells
    setGrades(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(k => { next[k] = { ...next[k], isDirty: false }; });
      return next;
    });
    setSaved(true);
  }

  const courseAssignments = assignments.filter(a => a.courseId === selectedCourse || true).slice(0, 6);
  const dirtyCount = Object.values(grades).filter(g => g.isDirty).length;

  const filteredStudents = students.filter(s => {
    if (filterStatus === 'all') return true;
    const hasUngraded = courseAssignments.some(a => {
      const g = grades[`${s.id}::${a.id}`];
      return g?.status === 'submitted';
    });
    if (filterStatus === 'ungraded') return hasUngraded;
    if (filterStatus === 'submitted') return hasUngraded;
    return true;
  });

  // Student average
  function studentAvg(studentId: string): number | null {
    const graded = courseAssignments
      .map(a => grades[`${studentId}::${a.id}`])
      .filter(g => g?.score !== null && g?.score !== undefined);
    if (graded.length === 0) return null;
    const sum = graded.reduce((s, g) => s + (g.score! / 100) * 100, 0);
    return Math.round(sum / graded.length);
  }

  // Assignment stats
  function assignmentStats(assignmentId: string) {
    const graded = students.map(s => grades[`${s.id}::${assignmentId}`]).filter(g => g?.score !== null);
    if (graded.length === 0) return { avg: null, graded: 0, total: students.length };
    const avg = Math.round(graded.reduce((s, g) => s + g.score!, 0) / graded.length);
    return { avg, graded: graded.length, total: students.length };
  }

  const activeCell = selectedCell ? grades[selectedCell] : null;
  const activeCellAssignment = selectedCell ? assignments.find(a => selectedCell.includes(a.id)) : null;
  const activeCellStudent    = selectedCell ? students.find(s => selectedCell.startsWith(s.id)) : null;

  return (
    <div className="p-4 md:p-6 max-w-full mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold" style={{ color: 'var(--t-text)' }}>SpeedGrader</h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Mass grading grid — click a cell to score &amp; leave feedback
          </p>
        </div>
        <div className="flex items-center gap-2">
          {dirtyCount > 0 && (
            <span className="text-sm" style={{ color: 'var(--sem-warning-text)' }}>
              {dirtyCount} unsaved change{dirtyCount !== 1 ? 's' : ''}
            </span>
          )}
          <button onClick={saveAll}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: 'var(--accent)' }}>
            <Save className="w-4 h-4" />
            Save All
          </button>
          {saved && <CheckCircle className="w-5 h-5" style={{ color: 'var(--sem-success-text)' }} />}
        </div>
      </div>

      {/* Course + filter controls */}
      <div className="flex flex-wrap gap-3">
        <select value={selectedCourse} onChange={e => setSelectedCourse(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm border outline-none"
          style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>
          {courses.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>

        <div className="flex gap-1 rounded-lg overflow-hidden border" style={{ borderColor: 'var(--t-border)' }}>
          {(['all', 'ungraded', 'submitted'] as const).map(f => (
            <button key={f} onClick={() => setFilterStatus(f)}
              className="px-3 py-1.5 text-sm capitalize"
              style={{
                background: filterStatus === f ? 'var(--accent)' : 'var(--t-card-bg)',
                color: filterStatus === f ? '#fff' : 'var(--t-text)',
              }}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        {/* Grade grid */}
        <div className="xl:col-span-3 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 text-left py-2 px-3 font-medium min-w-36"
                  style={{ background: 'var(--t-card-bg)', color: 'var(--t-text-secondary)', borderBottom: '2px solid var(--t-border)' }}>
                  Student
                </th>
                <th className="py-2 px-2 font-medium text-center"
                  style={{ color: 'var(--t-text-secondary)', borderBottom: '2px solid var(--t-border)' }}>
                  Avg
                </th>
                {courseAssignments.map(a => {
                  const stats = assignmentStats(a.id);
                  return (
                    <th key={a.id} className="py-2 px-2 font-medium min-w-24"
                      style={{ color: 'var(--t-text-secondary)', borderBottom: '2px solid var(--t-border)' }}>
                      <div className="text-center">
                        <p className="truncate max-w-24 text-xs">{a.title}</p>
                        <p className="text-xs font-normal opacity-70">/{a.maxGrade}pts</p>
                        {stats.avg !== null && (
                          <p className="text-xs font-normal" style={{ color: gradeColor(stats.avg) }}>
                            avg {stats.avg}%
                          </p>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student, si) => {
                const avg = studentAvg(student.id);
                return (
                  <tr key={student.id}
                    style={{ background: si % 2 === 0 ? 'transparent' : 'color-mix(in srgb, var(--t-border) 15%, transparent)' }}>
                    <td className="sticky left-0 py-2 px-3 font-medium"
                      style={{ background: si % 2 === 0 ? 'var(--t-card-bg)' : 'color-mix(in srgb, var(--t-border) 20%, var(--t-card-bg))', color: 'var(--t-text)' }}>
                      <div>
                        <p className="text-sm truncate">{student.firstName} {student.lastName}</p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Gr. {student.grade}</p>
                      </div>
                    </td>

                    {/* Average column */}
                    <td className="py-2 px-2 text-center">
                      <span className="text-sm font-semibold" style={{ color: gradeColor(avg) }}>
                        {avg !== null ? `${avg}%` : '—'}
                      </span>
                    </td>

                    {/* Score cells */}
                    {courseAssignments.map(a => {
                      const key = `${student.id}::${a.id}`;
                      const cell = grades[key];
                      const isSelected = selectedCell === key;
                      const pct = cell.score !== null ? Math.round((cell.score / a.maxGrade) * 100) : null;

                      return (
                        <td key={a.id} className="py-1 px-1">
                          <div
                            onClick={() => setSelectedCell(isSelected ? null : key)}
                            className="rounded-lg p-1.5 cursor-pointer border text-center transition-all"
                            style={{
                              borderColor: isSelected ? 'var(--accent)' : cell.isDirty ? 'var(--sem-warning-text)' : 'transparent',
                              background: isSelected ? 'color-mix(in srgb, var(--accent) 12%, transparent)' : 'transparent',
                            }}
                          >
                            {cell.status === 'missing' ? (
                              <span className="text-xs" style={{ color: 'var(--sem-danger-text)' }}>Missing</span>
                            ) : cell.status === 'submitted' && cell.score === null ? (
                              <span className="text-xs" style={{ color: 'var(--sem-warning-text)' }}>To grade</span>
                            ) : cell.score !== null ? (
                              <div>
                                <p className="text-sm font-bold" style={{ color: gradeColor(pct) }}>{cell.score}</p>
                                <p className="text-xs" style={{ color: gradeColor(pct) }}>{letterGrade(pct)}</p>
                              </div>
                            ) : (
                              <span className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>—</span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Detail panel */}
        <div className="xl:col-span-1">
          {activeCell && activeCellAssignment && activeCellStudent ? (
            <Card>
              <CardHeader>
                <h3 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
                  Grade Entry
                </h3>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>
                      {activeCellStudent.firstName} {activeCellStudent.lastName}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                      {activeCellAssignment.title}
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--t-text-secondary)' }}>
                      Score (max {activeCellAssignment.maxGrade})
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={activeCellAssignment.maxGrade}
                      value={activeCell.score ?? ''}
                      onChange={e => setScore(selectedCell!, e.target.value === '' ? null : Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg border text-sm outline-none"
                      style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
                      placeholder="Enter score…"
                    />
                    {activeCell.score !== null && (
                      <p className="text-xs mt-1" style={{ color: gradeColor(Math.round(activeCell.score / activeCellAssignment.maxGrade * 100)) }}>
                        {Math.round(activeCell.score / activeCellAssignment.maxGrade * 100)}% — {letterGrade(Math.round(activeCell.score / activeCellAssignment.maxGrade * 100))}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--t-text-secondary)' }}>
                      Feedback
                    </label>
                    <textarea
                      rows={4}
                      value={activeCell.feedback}
                      onChange={e => setFeedback(selectedCell!, e.target.value)}
                      placeholder="Leave feedback for student…"
                      className="w-full px-3 py-2 rounded-lg border text-sm outline-none resize-none"
                      style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
                    />
                  </div>

                  <button
                    onClick={() => { saveAll(); setSelectedCell(null); }}
                    className="w-full flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-medium text-white"
                    style={{ background: 'var(--accent)' }}
                  >
                    <Save className="w-4 h-4" /> Save Grade
                  </button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardContent>
                <div className="text-center py-6">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2" style={{ color: 'var(--t-text-secondary)' }} />
                  <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                    Click any cell to enter a score and feedback
                  </p>
                </div>

                {/* Assignment stats summary */}
                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>Assignment Summary</p>
                  {courseAssignments.map(a => {
                    const stats = assignmentStats(a.id);
                    return (
                      <div key={a.id}>
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-xs truncate" style={{ color: 'var(--t-text)' }}>{a.title}</span>
                          <span className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                            {stats.graded}/{stats.total}
                          </span>
                        </div>
                        <ProgressBar value={stats.graded} max={stats.total}
                          color={stats.graded === stats.total ? 'var(--sem-success-text)' : 'var(--sem-warning-text)'} />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
