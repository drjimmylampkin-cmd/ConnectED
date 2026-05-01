'use client';

import { useState, useEffect } from 'react';
import { TrendingUp, ChevronDown, ChevronUp, Printer, Mail, Download, BarChart2, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { trackClient } from '@/lib/analytics/track';

interface CourseGrade {
  courseId: string;
  courseTitle: string;
  courseCode: string;
  grade: string;
  percentage: number;
  trend: 'up' | 'down' | 'stable';
}

interface StudentReport {
  studentId: string;
  firstName: string;
  lastName: string;
  gpa: number;
  attendance: number;
  courses: CourseGrade[];
  comment?: string;
}

const REPORTING_PERIODS = [
  { id: 'q1', label: 'Q1 2025–26' },
  { id: 'q2', label: 'Q2 2025–26' },
  { id: 'q3', label: 'Q3 2025–26' },
  { id: 'q4', label: 'Q4 2025–26' },
];

const DEMO_COURSES: CourseGrade[] = [
  { courseId: 'c-1', courseTitle: 'AP English Literature', courseCode: 'ENG401', grade: 'A-', percentage: 91, trend: 'up' },
  { courseId: 'c-2', courseTitle: 'Algebra II',            courseCode: 'MATH302', grade: 'B+', percentage: 88, trend: 'stable' },
  { courseId: 'c-3', courseTitle: 'AP US History',         courseCode: 'HIST401', grade: 'A',  percentage: 95, trend: 'up' },
  { courseId: 'c-4', courseTitle: 'Chemistry',             courseCode: 'SCI301',  grade: 'B',  percentage: 83, trend: 'down' },
];

function makeReport(id: string, first: string, last: string, gpaBase: number): StudentReport {
  const shuffle = (arr: CourseGrade[]) => arr.map(c => ({
    ...c,
    percentage: Math.max(60, Math.min(100, c.percentage + Math.round((Math.random() - 0.5) * 10))),
  })).map(c => ({ ...c, grade: pctToGrade(c.percentage) }));
  return { studentId: id, firstName: first, lastName: last, gpa: gpaBase, attendance: 90 + Math.round(Math.random() * 9), courses: shuffle(DEMO_COURSES) };
}

function pctToGrade(p: number): string {
  if (p >= 97) return 'A+'; if (p >= 93) return 'A'; if (p >= 90) return 'A-';
  if (p >= 87) return 'B+'; if (p >= 83) return 'B'; if (p >= 80) return 'B-';
  if (p >= 77) return 'C+'; if (p >= 73) return 'C'; if (p >= 70) return 'C-';
  if (p >= 67) return 'D+'; if (p >= 63) return 'D'; return 'F';
}

const DEMO_REPORTS: StudentReport[] = [
  makeReport('st-1', 'Jordan',  'Williams', 3.7),
  makeReport('st-2', 'Amara',   'Johnson',  3.4),
  makeReport('st-3', 'Carlos',  'Rivera',   3.1),
  makeReport('st-4', 'Priya',   'Nair',     3.9),
  makeReport('st-5', 'Marcus',  'Lee',      2.8),
  makeReport('st-6', 'Sofia',   'Reyes',    3.6),
];

function gpaColor(gpa: number): string {
  if (gpa >= 3.5) return 'var(--sem-success-text)';
  if (gpa >= 2.5) return 'var(--sem-warning-text)';
  return 'var(--sem-danger-text)';
}

function TrendIcon({ trend }: { trend: 'up' | 'down' | 'stable' }) {
  if (trend === 'up')   return <ChevronUp   className="w-3.5 h-3.5 inline" style={{ color: 'var(--sem-success-text)' }} />;
  if (trend === 'down') return <ChevronDown className="w-3.5 h-3.5 inline" style={{ color: 'var(--sem-danger-text)' }} />;
  return <span className="inline-block w-3.5 h-3.5 text-center leading-none text-xs" style={{ color: 'var(--t-text-muted)' }}>—</span>;
}

export default function ProgressReportsPage() {
  const [period, setPeriod]     = useState(REPORTING_PERIODS[2] ?? REPORTING_PERIODS[0]);
  const [reports, setReports]   = useState<StudentReport[]>([]);
  const [loading, setLoading]   = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [sending, setSending]   = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState<string | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'progress-reports' });
  }, []);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/progress-reports?period=${period.id}`)
      .then(r => r.ok ? r.json() : null)
      .then(d => setReports(d?.data?.reports ?? DEMO_REPORTS))
      .catch(() => setReports(DEMO_REPORTS))
      .finally(() => setLoading(false));
  }, [period]);

  function toggleExpand(studentId: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(studentId) ? next.delete(studentId) : next.add(studentId);
      return next;
    });
  }

  async function emailReport(studentId: string) {
    setSending(studentId);
    setEmailError(null);
    setEmailSuccess(null);
    try {
      const res = await fetch('/api/progress-reports/email', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ studentId, period: period.id }),
      });
      if (!res.ok) {
        setEmailError(`Failed to send report (${res.status}). Please try again.`);
        return;
      }
      const student = reports.find(r => r.studentId === studentId);
      const name = [student?.firstName, student?.lastName].filter(Boolean).join(' ') || 'student';
      setEmailSuccess(`Report emailed for ${name}.`);
      trackClient('progress_report.email', { studentId, period: period.id });
    } catch {
      setEmailError('Network error. Report not sent — please try again.');
    } finally {
      setSending(null);
    }
  }

  function printReport(studentId: string) {
    window.print();
    trackClient('progress_report.print', { studentId, period: period.id });
  }

  const classAvgGpa = reports.length
    ? (reports.reduce((a, r) => a + r.gpa, 0) / reports.length).toFixed(2)
    : '—';

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <TrendingUp className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Progress Reports
        </h1>
        <div className="flex items-center gap-3">
          <div className="relative">
            <select
              value={period.id}
              onChange={e => {
                const p = REPORTING_PERIODS.find(p => p.id === e.target.value);
                if (p) { setPeriod(p); setEmailError(null); setEmailSuccess(null); }
              }}
              className="appearance-none pl-3 pr-8 py-2 rounded-lg text-sm"
              style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
              {REPORTING_PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
          </div>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium"
            style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
            <Printer className="w-4 h-4" /> Print All
          </button>
        </div>
      </div>

      {emailError   && <Alert variant="danger"  onDismiss={() => setEmailError(null)}>{emailError}</Alert>}
      {emailSuccess && <Alert variant="success" onDismiss={() => setEmailSuccess(null)}>{emailSuccess}</Alert>}

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Students',   value: reports.length.toString() },
          { label: 'Class GPA',  value: classAvgGpa },
          { label: 'Avg Attendance', value: reports.length ? `${Math.round(reports.reduce((a, r) => a + r.attendance, 0) / reports.length)}%` : '—' },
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

      {/* Reports list */}
      <Card>
        <CardHeader>
          <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>
            {period.label} — {reports.length} Students
          </h2>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>Loading…</div>
          ) : reports.map((report, i) => {
            const isExpanded = expanded.has(report.studentId);
            return (
              <div key={report.studentId} style={{ borderBottom: i < reports.length - 1 ? '1px solid var(--t-border)' : undefined }}>
                {/* Row header */}
                <div
                  className="flex items-center gap-4 px-5 py-4 cursor-pointer"
                  style={{ background: isExpanded ? 'var(--t-accent-light)' : undefined }}
                  onClick={() => toggleExpand(report.studentId)}>
                  <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold shrink-0"
                    style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                    {report.firstName[0]}{report.lastName[0]}
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>
                      {report.lastName}, {report.firstName}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                      {report.courses.length} courses · {report.attendance}% attendance
                    </p>
                  </div>
                  <div className="flex items-center gap-6 mr-4">
                    <div className="text-center">
                      <p className="text-lg font-bold" style={{ color: gpaColor(report.gpa) }}>{report.gpa.toFixed(2)}</p>
                      <p className="text-[11px]" style={{ color: 'var(--t-text-muted)' }}>GPA</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => emailReport(report.studentId)}
                      disabled={sending === report.studentId}
                      title="Email report to guardian"
                      className="p-2 rounded-lg transition-colors disabled:opacity-50"
                      style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
                      {sending === report.studentId
                        ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        : <Mail className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => printReport(report.studentId)}
                      title="Print report"
                      className="p-2 rounded-lg transition-colors"
                      style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      className="p-2 rounded-lg transition-colors"
                      style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
                      <Download className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
                    style={{ color: 'var(--t-text-muted)' }} />
                </div>

                {/* Expanded course detail */}
                {isExpanded && (
                  <div className="px-5 pb-4" style={{ background: 'var(--t-surface-alt)' }}>
                    <table className="w-full text-sm mt-2">
                      <thead>
                        <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                          {['Course', 'Code', 'Grade', 'Score', 'Trend'].map(h => (
                            <th key={h} className="text-left py-2 pr-4 text-xs font-semibold"
                              style={{ color: 'var(--t-text-muted)' }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {report.courses.map(c => (
                          <tr key={c.courseId} style={{ borderBottom: '1px solid var(--t-border)' }}>
                            <td className="py-2 pr-4 font-medium" style={{ color: 'var(--t-text)' }}>{c.courseTitle}</td>
                            <td className="py-2 pr-4 text-xs" style={{ color: 'var(--t-text-muted)' }}>{c.courseCode}</td>
                            <td className="py-2 pr-4 font-bold"
                              style={{ color: c.percentage >= 80 ? 'var(--sem-success-text)' : c.percentage >= 70 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)' }}>
                              {c.grade}
                            </td>
                            <td className="py-2 pr-4" style={{ color: 'var(--t-text-secondary)' }}>{c.percentage}%</td>
                            <td className="py-2"><TrendIcon trend={c.trend} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {report.comment && (
                      <p className="mt-3 text-xs p-3 rounded-lg" style={{ background: 'var(--t-surface)', color: 'var(--t-text-secondary)', border: '1px solid var(--t-border)' }}>
                        {report.comment}
                      </p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
