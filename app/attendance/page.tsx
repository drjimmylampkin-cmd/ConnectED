'use client';

import { useState, useMemo } from 'react';
import {
  CheckCircle, XCircle, Clock, Globe, Save, ChevronLeft,
  ChevronRight, Users, ClipboardList, TrendingDown,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData } from '@/lib/data/generators';

type AttStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED' | 'REMOTE';

interface AttendanceRow {
  studentId: string;
  name: string;
  status: AttStatus;
  minutesLate: number;
  note: string;
}

const STATUS_CONFIG: Record<AttStatus, { label: string; color: string; icon: React.ReactNode }> = {
  PRESENT: { label: 'Present', color: 'var(--sem-success-text)', icon: <CheckCircle className="w-4 h-4" /> },
  ABSENT:  { label: 'Absent',  color: 'var(--sem-danger-text)',  icon: <XCircle    className="w-4 h-4" /> },
  LATE:    { label: 'Late',    color: 'var(--sem-warning-text)', icon: <Clock      className="w-4 h-4" /> },
  EXCUSED: { label: 'Excused', color: '#8b5cf6',                 icon: <Globe      className="w-4 h-4" /> },
  REMOTE:  { label: 'Remote',  color: '#0891b2',                 icon: <Globe      className="w-4 h-4" /> },
};

function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

function addDays(iso: string, n: number) {
  const d = new Date(iso);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

function fmt(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function AttendancePage() {
  const courses = mockData.courses.slice(0, 6);
  const students = mockData.students.slice(0, 20);

  const [selectedCourse, setSelectedCourse] = useState(courses[0].id);
  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [saved, setSaved] = useState(false);
  const [view, setView] = useState<'roll-call' | 'summary'>('roll-call');

  // Attendance state keyed by studentId
  const [records, setRecords] = useState<Record<string, AttendanceRow>>(() => {
    const init: Record<string, AttendanceRow> = {};
    students.forEach(s => {
      init[s.id] = { studentId: s.id, name: `${s.firstName} ${s.lastName}`, status: 'PRESENT', minutesLate: 0, note: '' };
    });
    return init;
  });

  function setStatus(studentId: string, status: AttStatus) {
    setSaved(false);
    setRecords(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], status, minutesLate: status !== 'LATE' ? 0 : prev[studentId].minutesLate },
    }));
  }

  function setNote(studentId: string, note: string) {
    setSaved(false);
    setRecords(prev => ({ ...prev, [studentId]: { ...prev[studentId], note } }));
  }

  function setLateMinutes(studentId: string, minutesLate: number) {
    setRecords(prev => ({ ...prev, [studentId]: { ...prev[studentId], minutesLate } }));
  }

  function markAll(status: AttStatus) {
    setSaved(false);
    setRecords(prev => {
      const next = { ...prev };
      Object.keys(next).forEach(id => { next[id] = { ...next[id], status }; });
      return next;
    });
  }

  function handleSave() {
    // In production: POST /api/attendance with records
    setSaved(true);
  }

  const stats = useMemo(() => {
    const vals = Object.values(records);
    const total = vals.length;
    const counts = vals.reduce((acc, r) => { acc[r.status] = (acc[r.status] ?? 0) + 1; return acc; }, {} as Record<string, number>);
    const attendanceRate = total > 0 ? Math.round(((counts.PRESENT ?? 0) + (counts.LATE ?? 0) + (counts.REMOTE ?? 0)) / total * 100) : 0;
    return { total, counts, attendanceRate };
  }, [records]);

  // Historical summary mock data
  const historicalSummary = students.slice(0, 10).map((s, i) => ({
    id: s.id,
    name: `${s.firstName} ${s.lastName}`,
    present: 18 - i % 3,
    absent: i % 3,
    late: i % 2,
    rate: Math.round((18 - i % 3) / 20 * 100),
  }));

  const course = courses.find(c => c.id === selectedCourse);

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <ClipboardList className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            Attendance
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Daily roll call and attendance history
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setView('roll-call')}
            className="px-3 py-1.5 rounded-lg text-sm font-medium border"
            style={{
              background: view === 'roll-call' ? 'var(--accent)' : 'var(--t-card-bg)',
              borderColor: view === 'roll-call' ? 'var(--accent)' : 'var(--t-border)',
              color: view === 'roll-call' ? '#fff' : 'var(--t-text)',
            }}
          >
            Roll Call
          </button>
          <button
            onClick={() => setView('summary')}
            className="px-3 py-1.5 rounded-lg text-sm font-medium border"
            style={{
              background: view === 'summary' ? 'var(--accent)' : 'var(--t-card-bg)',
              borderColor: view === 'summary' ? 'var(--accent)' : 'var(--t-border)',
              color: view === 'summary' ? '#fff' : 'var(--t-text)',
            }}
          >
            Summary
          </button>
        </div>
      </div>

      {view === 'roll-call' && (
        <>
          {/* Controls */}
          <div className="flex flex-wrap gap-3 items-center">
            <select
              value={selectedCourse}
              onChange={e => setSelectedCourse(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm border outline-none"
              style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
            >
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.title} — Period {c.period}</option>
              ))}
            </select>

            <div className="flex items-center gap-1">
              <button onClick={() => setSelectedDate(addDays(selectedDate, -1))}
                className="p-1.5 rounded" style={{ color: 'var(--t-text-secondary)' }}>
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="px-3 py-1.5 rounded-lg text-sm border outline-none"
                style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
              />
              <button onClick={() => setSelectedDate(addDays(selectedDate, 1))}
                className="p-1.5 rounded" style={{ color: 'var(--t-text-secondary)' }}>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Stats bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(stats.counts).map(([status, count]) => (
              <div key={status} className="flex items-center gap-2 p-2 rounded-lg border"
                style={{ borderColor: 'var(--t-border)', background: 'var(--t-card-bg)' }}>
                <span style={{ color: STATUS_CONFIG[status as AttStatus].color }}>
                  {STATUS_CONFIG[status as AttStatus].icon}
                </span>
                <div>
                  <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{STATUS_CONFIG[status as AttStatus].label}</p>
                  <p className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{count}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Attendance rate */}
          <div className="flex items-center gap-4">
            <span className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>
              Attendance Rate: {stats.attendanceRate}%
            </span>
            <div className="flex-1">
              <ProgressBar value={stats.attendanceRate} max={100}
                color={stats.attendanceRate >= 90 ? 'var(--sem-success-text)' : stats.attendanceRate >= 75 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)'} />
            </div>
          </div>

          {/* Quick mark all */}
          <div className="flex flex-wrap gap-2 items-center">
            <span className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>Mark all:</span>
            {(['PRESENT', 'ABSENT', 'REMOTE'] as AttStatus[]).map(s => (
              <button key={s} onClick={() => markAll(s)}
                className="px-3 py-1 rounded-full text-xs border font-medium"
                style={{ borderColor: STATUS_CONFIG[s].color, color: STATUS_CONFIG[s].color }}>
                {STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>

          {/* Roll call table */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>
                  {course?.title} — {fmt(selectedDate)}
                </h2>
                <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                  {students.length} students
                </span>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {students.map((student, idx) => {
                  const row = records[student.id];
                  if (!row) return null;
                  return (
                    <div key={student.id}
                      className="flex flex-wrap items-center gap-2 p-2 rounded-lg"
                      style={{ background: idx % 2 === 0 ? 'transparent' : 'var(--t-border)' + '22' }}>
                      {/* Name */}
                      <div className="w-40 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                          {row.name}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                          Gr. {student.grade}
                        </p>
                      </div>

                      {/* Status buttons */}
                      <div className="flex gap-1 flex-wrap">
                        {(Object.keys(STATUS_CONFIG) as AttStatus[]).map(s => (
                          <button
                            key={s}
                            onClick={() => setStatus(student.id, s)}
                            title={STATUS_CONFIG[s].label}
                            className="px-2 py-1 rounded text-xs font-medium border transition-colors"
                            style={{
                              background: row.status === s ? STATUS_CONFIG[s].color : 'transparent',
                              borderColor: STATUS_CONFIG[s].color,
                              color: row.status === s ? '#fff' : STATUS_CONFIG[s].color,
                            }}
                          >
                            {STATUS_CONFIG[s].label}
                          </button>
                        ))}
                      </div>

                      {/* Minutes late (only when LATE) */}
                      {row.status === 'LATE' && (
                        <div className="flex items-center gap-1">
                          <label className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>min late:</label>
                          <input
                            type="number" min={1} max={120}
                            value={row.minutesLate}
                            onChange={e => setLateMinutes(student.id, Number(e.target.value))}
                            className="w-14 px-1.5 py-0.5 rounded text-xs border outline-none"
                            style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
                          />
                        </div>
                      )}

                      {/* Note */}
                      <input
                        placeholder="Note…"
                        value={row.note}
                        onChange={e => setNote(student.id, e.target.value)}
                        className="flex-1 min-w-24 px-2 py-1 rounded text-xs border outline-none"
                        style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
                      />
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white"
              style={{ background: 'var(--accent)' }}
            >
              <Save className="w-4 h-4" /> Save Attendance
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-sm" style={{ color: 'var(--sem-success-text)' }}>
                <CheckCircle className="w-4 h-4" /> Saved
              </span>
            )}
          </div>
        </>
      )}

      {view === 'summary' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card>
              <CardContent>
                <div className="flex items-center gap-3">
                  <Users className="w-8 h-8" style={{ color: 'var(--accent)' }} />
                  <div>
                    <p className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>94%</p>
                    <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Overall Rate</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <div className="flex items-center gap-3">
                  <XCircle className="w-8 h-8" style={{ color: 'var(--sem-danger-text)' }} />
                  <div>
                    <p className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>3</p>
                    <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>At-Risk Students (&lt;80%)</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent>
                <div className="flex items-center gap-3">
                  <TrendingDown className="w-8 h-8" style={{ color: 'var(--sem-warning-text)' }} />
                  <div>
                    <p className="text-2xl font-bold" style={{ color: 'var(--t-text)' }}>7</p>
                    <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Chronic Absences</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>Student Attendance Summary</h2>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {historicalSummary.map(s => (
                  <div key={s.id} className="flex items-center gap-3">
                    <div className="w-36 min-w-0">
                      <p className="text-sm truncate" style={{ color: 'var(--t-text)' }}>{s.name}</p>
                    </div>
                    <div className="flex-1">
                      <ProgressBar value={s.rate} max={100}
                        color={s.rate >= 90 ? 'var(--sem-success-text)' : s.rate >= 75 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)'} />
                    </div>
                    <div className="flex gap-2 text-xs flex-shrink-0">
                      <span style={{ color: 'var(--sem-success-text)' }}>{s.present}P</span>
                      <span style={{ color: 'var(--sem-danger-text)' }}>{s.absent}A</span>
                      <span style={{ color: 'var(--sem-warning-text)' }}>{s.late}L</span>
                      <Badge variant={s.rate >= 90 ? 'success' : s.rate >= 75 ? 'warning' : 'danger'} size="sm">
                        {s.rate}%
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
