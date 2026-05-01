'use client';

import { useState, useEffect } from 'react';
import { ClipboardList, Check, X, Clock, Minus, Wifi, Save, ChevronDown } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { trackClient } from '@/lib/analytics/track';

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused' | 'remote';

interface Student { id: string; firstName: string; lastName: string; }
interface AttendanceRecord { studentId: string; status: AttendanceStatus; note?: string; }
interface Course { id: string; title: string; code: string; }

const STATUS_CONFIG: Record<AttendanceStatus, { label: string; icon: React.ElementType; bg: string; text: string }> = {
  present: { label: 'Present', icon: Check,  bg: 'var(--sem-success-bg)', text: 'var(--sem-success-text)' },
  absent:  { label: 'Absent',  icon: X,      bg: 'var(--sem-danger-bg)',  text: 'var(--sem-danger-text)'  },
  late:    { label: 'Late',    icon: Clock,  bg: 'var(--sem-warning-bg)', text: 'var(--sem-warning-text)' },
  excused: { label: 'Excused', icon: Minus,  bg: 'var(--sem-info-bg)',    text: 'var(--sem-info-text)'    },
  remote:  { label: 'Remote',  icon: Wifi,   bg: 'var(--sem-purple-bg)',  text: 'var(--sem-purple-text)'  },
};

const FALLBACK_COURSES: Course[] = [
  { id: 'c-1', title: 'AP English Literature', code: 'ENG401'  },
  { id: 'c-2', title: 'Algebra II',            code: 'MATH302' },
  { id: 'c-3', title: 'AP US History',         code: 'HIST401' },
];

export default function AttendancePage() {
  const [courses, setCourses]               = useState<Course[]>([]);
  const [course, setCourse]                 = useState<Course | null>(null);
  const [students, setStudents]             = useState<Student[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [date, setDate]                     = useState(new Date().toISOString().split('T')[0]);
  const [records, setRecords]               = useState<Record<string, AttendanceRecord>>({});
  const [saving, setSaving]                 = useState(false);
  const [saved, setSaved]                   = useState(false);
  const [saveError, setSaveError]           = useState<string | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'attendance' });
    fetch('/api/courses?limit=50')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const list: Course[] = d?.data?.courses ?? FALLBACK_COURSES;
        setCourses(list);
        if (list.length) setCourse(list[0]);
      })
      .catch(() => { setCourses(FALLBACK_COURSES); setCourse(FALLBACK_COURSES[0]); })
      .finally(() => setLoadingCourses(false));
  }, []);

  useEffect(() => {
    if (!course) return;
    setLoadingStudents(true);
    fetch('/api/admin/users?role=student&limit=100')
      .then(r => r.ok ? r.json() : null)
      .then(d => {
        const list: Student[] = (d?.data?.users ?? []).map((u: { id: string; firstName: string; lastName: string }) => ({
          id: u.id, firstName: u.firstName, lastName: u.lastName,
        }));
        setStudents(list.length ? list : []);
        const init: Record<string, AttendanceRecord> = {};
        list.forEach(s => { init[s.id] = { studentId: s.id, status: 'present' }; });
        setRecords(init);
      })
      .catch(() => setStudents([]))
      .finally(() => setLoadingStudents(false));
  }, [course]);

  function setStatus(studentId: string, status: AttendanceStatus) {
    setRecords(prev => ({ ...prev, [studentId]: { ...prev[studentId], studentId, status } }));
    setSaved(false);
  }

  async function saveAttendance() {
    if (!course) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/attendance', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          courseId: course.id,
          date,
          records:  Object.values(records),
        }),
      });
      if (!res.ok) {
        setSaveError('Failed to save attendance. Please try again.');
        return;
      }
      setSaved(true);
      trackClient('attendance.save', { courseId: course.id, date, count: Object.keys(records).length });
    } catch {
      setSaveError('Network error. Attendance not saved.');
    } finally {
      setSaving(false);
    }
  }

  const summary = {
    present: Object.values(records).filter(r => r.status === 'present').length,
    absent:  Object.values(records).filter(r => r.status === 'absent').length,
    late:    Object.values(records).filter(r => r.status === 'late').length,
    excused: Object.values(records).filter(r => r.status === 'excused').length,
    remote:  Object.values(records).filter(r => r.status === 'remote').length,
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <ClipboardList className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Attendance
        </h1>
        <div className="flex items-center gap-3">
          <input type="date" value={date} onChange={e => { setDate(e.target.value); setSaved(false); }}
            className="themed-input px-3 py-2 rounded-lg text-sm"
            aria-label="Attendance date" />
          <Button onClick={saveAttendance} loading={saving} icon={<Save className="w-4 h-4" />}>
            {saving ? 'Saving…' : saved ? 'Saved!' : 'Save'}
          </Button>
        </div>
      </div>

      {saveError && <Alert variant="danger" onDismiss={() => setSaveError(null)}>{saveError}</Alert>}

      {/* Course selector */}
      <Card>
        <CardContent className="py-3">
          {loadingCourses ? (
            <ListSkeleton rows={1} />
          ) : (
            <div className="flex items-center gap-3">
              <label className="text-sm font-medium shrink-0" style={{ color: 'var(--t-text)' }}>Course</label>
              <div className="relative flex-1 max-w-xs">
                <select
                  value={course?.id ?? ''}
                  onChange={e => setCourse(courses.find(c => c.id === e.target.value) ?? null)}
                  className="w-full appearance-none pl-3 pr-8 py-2 rounded-lg text-sm"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.code} — {c.title}</option>)}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary bar */}
      <div className="grid grid-cols-5 gap-2">
        {(Object.entries(summary) as [AttendanceStatus, number][]).map(([status, count]) => {
          const cfg = STATUS_CONFIG[status];
          return (
            <div key={status} className="rounded-xl px-3 py-2 text-center" style={{ background: cfg.bg }}>
              <p className="text-lg font-bold" style={{ color: cfg.text }}>{count}</p>
              <p className="text-[11px] font-medium" style={{ color: cfg.text }}>{cfg.label}</p>
            </div>
          );
        })}
      </div>

      {/* Roll call */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>
            Roll Call — {loadingStudents ? '…' : `${students.length} students`}
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {loadingStudents ? (
            <ListSkeleton rows={4} />
          ) : students.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No students enrolled in this course.</p>
          ) : students.map((student, i) => {
            const record  = records[student.id];
            const current = record?.status ?? 'present';
            return (
              <div
                key={student.id}
                className="flex items-center gap-4 px-5 py-3"
                style={{
                  borderBottom: i < students.length - 1 ? '1px solid var(--t-border)' : undefined,
                  background:   i % 2 === 1 ? 'var(--t-surface-alt)' : undefined,
                }}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                  style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                  {student.firstName[0]}{student.lastName[0]}
                </div>
                <span className="flex-1 text-sm font-medium" style={{ color: 'var(--t-text)' }}>
                  {student.lastName}, {student.firstName}
                </span>
                <div className="flex items-center gap-1.5">
                  {(Object.keys(STATUS_CONFIG) as AttendanceStatus[]).map(status => {
                    const cfg = STATUS_CONFIG[status];
                    const Icon = cfg.icon;
                    const active = current === status;
                    return (
                      <button
                        key={status}
                        onClick={() => setStatus(student.id, status)}
                        title={cfg.label}
                        aria-label={`Mark ${student.firstName} ${cfg.label}`}
                        aria-pressed={active}
                        className="w-8 h-8 rounded-lg flex items-center justify-center transition-all"
                        style={{
                          background: active ? cfg.bg : 'var(--t-surface-alt)',
                          border:     active ? `1.5px solid ${cfg.text}` : '1.5px solid transparent',
                          color:      active ? cfg.text : 'var(--t-text-muted)',
                          transform:  active ? 'scale(1.1)' : undefined,
                        }}>
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
