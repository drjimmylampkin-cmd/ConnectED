'use client';

import { useState, useEffect } from 'react';
import { Zap, Save, ChevronDown, BarChart2, Check, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { trackClient } from '@/lib/analytics/track';

// ── Types ────────────────────────────────────────────────────────────────────

interface Course     { id: string; code: string; title: string; subject: string; }
interface Assignment { id: string; title: string; pointsPossible: number; type: string; dueAt: string | null; }
interface Student    { id: string; firstName: string; lastName: string; }

interface Submission {
  id: string; studentId: string;
  grade: number | null; feedback: string;
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default function SpeedGraderPage() {
  const [courses, setCourses]               = useState<Course[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [assignments, setAssignments]       = useState<Assignment[]>([]);
  const [assignment, setAssignment]         = useState<Assignment | null>(null);
  const [students, setStudents]             = useState<Student[]>([]);
  const [submissions, setSubmissions]       = useState<Record<string, Submission>>({});
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingData, setLoadingData]       = useState(false);
  const [saving, setSaving]                 = useState<string | null>(null);
  const [savedIds, setSavedIds]             = useState<Set<string>>(new Set());
  const [saveError, setSaveError]           = useState<string | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'speedgrader' });
    fetch('/api/courses?limit=20')
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => {
        if (d.ok) {
          const list: Course[] = d.data.courses ?? [];
          setCourses(list);
          if (list.length) setSelectedCourse(list[0]);
        }
      })
      .catch(() => setSaveError('Failed to load courses.'))
      .finally(() => setLoadingCourses(false));
  }, []);

  useEffect(() => {
    if (!selectedCourse) return;
    setLoadingData(true);
    setAssignment(null);
    setSavedIds(new Set());

    Promise.all([
      fetch(`/api/grades?courseId=${selectedCourse.id}`).then(r => r.ok ? r.json() : null),
      fetch('/api/admin/users?role=student&limit=100').then(r => r.ok ? r.json() : null),
    ])
      .then(([gradesD, usersD]) => {
        const apiAssignments: Assignment[] = gradesD?.data?.assignments ?? [];
        setAssignments(apiAssignments);
        if (apiAssignments.length) setAssignment(apiAssignments[0]);

        const apiStudents: Student[] = (usersD?.data?.users ?? []).map((u: { id: string; firstName: string; lastName: string }) => ({
          id: u.id, firstName: u.firstName, lastName: u.lastName,
        }));
        setStudents(apiStudents);

        const init: Record<string, Submission> = {};
        apiStudents.forEach(s => {
          const existingSub = gradesD?.data?.gradebook
            ?.find((g: { studentId: string }) => g.studentId === s.id)
            ?.submissions?.find((sub: { assignmentId: string }) => sub.assignmentId === apiAssignments[0]?.id);
          init[s.id] = {
            id:        existingSub?.id ?? `new-${s.id}`,
            studentId: s.id,
            grade:     existingSub?.score ?? null,
            feedback:  existingSub?.feedback ?? '',
          };
        });
        setSubmissions(init);
      })
      .catch(() => setSaveError('Failed to load course data.'))
      .finally(() => setLoadingData(false));
  }, [selectedCourse]);

  // Reset submissions when the assignment changes
  useEffect(() => {
    if (!assignment || students.length === 0) return;
    setSubmissions(prev => {
      const next: Record<string, Submission> = {};
      students.forEach(s => { next[s.id] = { ...prev[s.id], grade: null, feedback: '', id: `new-${s.id}` }; });
      return next;
    });
    setSavedIds(new Set());
  }, [assignment?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  function updateGrade(studentId: string, grade: string) {
    const max    = assignment?.pointsPossible ?? 100;
    const parsed = grade === '' ? null : Math.min(max, Math.max(0, Number(grade)));
    setSubmissions(prev => ({ ...prev, [studentId]: { ...prev[studentId], grade: isNaN(parsed as number) ? null : parsed } }));
    setSavedIds(prev => { const s = new Set(prev); s.delete(studentId); return s; });
  }

  function updateFeedback(studentId: string, feedback: string) {
    setSubmissions(prev => ({ ...prev, [studentId]: { ...prev[studentId], feedback } }));
    setSavedIds(prev => { const s = new Set(prev); s.delete(studentId); return s; });
  }

  async function saveGrade(studentId: string) {
    if (!assignment) return;
    const sub = submissions[studentId];
    setSaving(studentId);
    try {
      const res = await fetch(`/api/assignments/${assignment.id}/submissions`, {
        method:  'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ submissionId: sub.id, grade: sub.grade, feedback: sub.feedback }),
      });
      if (!res.ok) {
        const student = students.find(s => s.id === studentId);
        setSaveError(`Failed to save grade for ${student?.firstName ?? studentId}.`);
        return;
      }
      setSavedIds(prev => new Set(prev).add(studentId));
      trackClient('assignment.grade', { assignmentId: assignment.id, studentId });
    } catch {
      setSaveError('Network error. Grade not saved — please try again.');
    } finally {
      setSaving(null);
    }
  }

  async function saveAll() {
    setSaveError(null);
    for (const studentId of Object.keys(submissions)) {
      if (submissions[studentId].grade !== null) await saveGrade(studentId);
    }
  }

  const graded   = Object.values(submissions).filter(s => s.grade !== null).length;
  const total    = students.length;
  const avgGrade = graded === 0 ? null
    : Object.values(submissions).reduce((a, s) => a + (s.grade ?? 0), 0) / graded;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Zap className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          SpeedGrader
        </h1>
        <Button onClick={saveAll} icon={<Save className="w-4 h-4" />}>Save All Grades</Button>
      </div>

      {saveError && <Alert variant="danger" onDismiss={() => setSaveError(null)}>{saveError}</Alert>}

      {/* Course + assignment selectors */}
      <Card>
        <CardContent className="py-3">
          <div className="flex items-center gap-3 flex-wrap">
            <label className="text-sm font-medium shrink-0" style={{ color: 'var(--t-text)' }}>Course</label>
            {loadingCourses ? <div className="flex-1 max-w-xs"><ListSkeleton rows={1} /></div> : (
              <div className="relative">
                <select
                  value={selectedCourse?.id ?? ''}
                  onChange={e => setSelectedCourse(courses.find(c => c.id === e.target.value) ?? null)}
                  className="appearance-none pl-3 pr-8 py-2 rounded-lg text-sm"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
              </div>
            )}

            {assignments.length > 0 && (
              <>
                <label className="text-sm font-medium shrink-0" style={{ color: 'var(--t-text)' }}>Assignment</label>
                <div className="relative">
                  <select
                    value={assignment?.id ?? ''}
                    onChange={e => setAssignment(assignments.find(a => a.id === e.target.value) ?? null)}
                    className="appearance-none pl-3 pr-8 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
                    {assignments.map(a => <option key={a.id} value={a.id}>{a.title} ({a.pointsPossible} pts)</option>)}
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Stats bar */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Progress',   value: total ? `${graded}/${total}` : '—' },
          { label: 'Avg Score',  value: avgGrade !== null ? `${avgGrade.toFixed(1)}/${assignment?.pointsPossible ?? 100}` : '—' },
          { label: 'Completion', value: total ? `${Math.round((graded / total) * 100)}%` : '—' },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="py-3 flex items-center gap-3">
              <BarChart2 className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{stat.value}</p>
                <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Grading grid */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>
            {assignment ? `${assignment.title} — ${assignment.pointsPossible} pts` : 'Select an assignment above'}
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {loadingData ? (
            <ListSkeleton rows={5} />
          ) : students.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No students found.</p>
          ) : students.map((student, i) => {
            const sub      = submissions[student.id];
            const isSaved  = savedIds.has(student.id);
            const isSaving = saving === student.id;
            const max      = assignment?.pointsPossible ?? 100;
            const pct      = sub?.grade !== null && sub?.grade !== undefined ? (sub.grade / max) * 100 : null;
            const scoreColor = pct === null ? 'var(--t-text-muted)'
              : pct >= 80 ? 'var(--sem-success-text)'
              : pct >= 60 ? 'var(--sem-warning-text)'
              : 'var(--sem-danger-text)';
            return (
              <div key={student.id} className="p-4" style={{ borderBottom: i < students.length - 1 ? '1px solid var(--t-border)' : undefined }}>
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                    style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                    {student.firstName[0]}{student.lastName[0]}
                  </div>
                  <span className="font-medium text-sm min-w-[140px]" style={{ color: 'var(--t-text)' }}>
                    {student.lastName}, {student.firstName}
                  </span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0} max={max}
                      value={sub?.grade ?? ''}
                      onChange={e => updateGrade(student.id, e.target.value)}
                      placeholder="—"
                      disabled={!assignment}
                      className="w-20 text-center px-2 py-1.5 rounded-lg text-sm font-bold disabled:opacity-40"
                      style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: scoreColor }} />
                    <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>/ {max}</span>
                  </div>
                  <input
                    type="text"
                    value={sub?.feedback ?? ''}
                    onChange={e => updateFeedback(student.id, e.target.value)}
                    placeholder="Feedback (optional)…"
                    disabled={!assignment}
                    className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg text-sm disabled:opacity-40"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
                  <button
                    onClick={() => saveGrade(student.id)}
                    disabled={isSaving || !assignment || sub?.grade === null}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40"
                    style={{
                      background: isSaved ? 'var(--sem-success-bg)' : 'var(--t-surface-alt)',
                      color:      isSaved ? 'var(--sem-success-text)' : 'var(--t-text-secondary)',
                      border:     '1px solid var(--t-border)',
                    }}>
                    {isSaved ? <Check className="w-3.5 h-3.5" /> : isSaving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    {isSaving ? 'Saving…' : isSaved ? 'Saved' : 'Save'}
                  </button>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
