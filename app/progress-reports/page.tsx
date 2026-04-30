'use client';

import { useState } from 'react';
import {
  FileText, Download, Mail, Printer, ChevronDown, ChevronUp,
  TrendingUp, TrendingDown, Minus, CheckCircle, AlertTriangle,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { mockData } from '@/lib/data/generators';

const STUDENTS = mockData.students.slice(0, 12);
const COURSES  = mockData.courses.slice(0, 5);

interface StudentReport {
  studentId: string;
  name: string;
  grade: string;
  gpa: number;
  courses: Array<{ title: string; numeric: number; letter: string; delta: number }>;
  attendance: { present: number; absent: number; late: number; rate: number };
  behaviorNotes: string;
  counselorSummary: string;
}

function letterGrade(n: number) {
  if (n >= 93) return 'A';  if (n >= 90) return 'A−';
  if (n >= 87) return 'B+'; if (n >= 83) return 'B';
  if (n >= 80) return 'B−'; if (n >= 77) return 'C+';
  if (n >= 73) return 'C';  return 'D';
}

function buildReport(s: typeof STUDENTS[0], idx: number): StudentReport {
  const courseGrades = COURSES.map((c, ci) => {
    const base = 65 + ((idx * 7 + ci * 11) % 30);
    return { title: c.title, numeric: base, letter: letterGrade(base), delta: (ci % 3) - 1 };
  });
  const avg = Math.round(courseGrades.reduce((a, c) => a + c.numeric, 0) / courseGrades.length);
  return {
    studentId: s.id,
    name: `${s.firstName} ${s.lastName}`,
    grade: s.grade,
    gpa: +(avg / 25).toFixed(2),
    courses: courseGrades,
    attendance: { present: 18 - idx % 3, absent: idx % 2, late: idx % 3, rate: Math.round((18 - idx % 3) / 20 * 100) },
    behaviorNotes: idx % 4 === 0 ? 'Student shows excellent participation and leadership.' : idx % 4 === 1 ? 'Some tardiness noted — parent contacted.' : 'No concerns at this time.',
    counselorSummary: idx % 3 === 0 ? 'Student is on track for college-prep coursework. Recommend AP enrollment next semester.' : 'Meeting academic expectations. Continue monitoring.',
  };
}

const ALL_REPORTS = STUDENTS.map((s, i) => buildReport(s, i));

const PERIOD_OPTIONS = ['Q3 2025-26 (Jan–Mar)', 'Q2 2025-26 (Oct–Dec)', 'Q1 2025-26 (Aug–Sep)'];

export default function ProgressReportsPage() {
  const [period, setPeriod]         = useState(PERIOD_OPTIONS[0]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sent, setSent]             = useState<Set<string>>(new Set());

  function toggleSelect(id: string) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function selectAll() {
    setSelectedIds(new Set(ALL_REPORTS.map(r => r.studentId)));
  }

  function deselectAll() {
    setSelectedIds(new Set());
  }

  function sendSelected() {
    setSent(prev => new Set([...prev, ...selectedIds]));
    setSelectedIds(new Set());
  }

  function printReport(id: string) {
    window.print();
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5 print:p-0">
      {/* Header — hidden when printing */}
      <div className="print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <FileText className="w-6 h-6" style={{ color: 'var(--accent)' }} />
              Progress Reports
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
              Generate, preview &amp; send reports to families
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select value={period} onChange={e => setPeriod(e.target.value)}
              className="px-3 py-2 rounded-lg text-sm border outline-none"
              style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>
              {PERIOD_OPTIONS.map(p => <option key={p}>{p}</option>)}
            </select>
          </div>
        </div>

        {/* Bulk actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button onClick={selectAll} className="text-sm" style={{ color: 'var(--accent)' }}>Select all</button>
          <button onClick={deselectAll} className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Deselect all</button>
          <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>{selectedIds.size} selected</span>
          {selectedIds.size > 0 && (
            <button onClick={sendSelected}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-white"
              style={{ background: 'var(--accent)' }}>
              <Mail className="w-4 h-4" /> Email to Families ({selectedIds.size})
            </button>
          )}
        </div>
      </div>

      {/* Reports list */}
      <div className="space-y-3">
        {ALL_REPORTS.map(report => {
          const isExpanded = expandedId === report.studentId;
          const wasSent    = sent.has(report.studentId);

          return (
            <Card key={report.studentId}>
              <CardContent>
                {/* Summary row */}
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.has(report.studentId)}
                    onChange={() => toggleSelect(report.studentId)}
                    className="w-4 h-4 print:hidden"
                    style={{ accentColor: 'var(--accent)' }}
                  />

                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
                    <div className="sm:col-span-2">
                      <p className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{report.name}</p>
                      <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Grade {report.grade}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold" style={{ color: report.gpa >= 3 ? 'var(--sem-success-text)' : report.gpa >= 2 ? 'var(--sem-warning-text)' : 'var(--sem-danger-text)' }}>
                        {report.gpa}
                      </p>
                      <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>GPA</p>
                    </div>
                    <div className="text-center">
                      <p className="text-lg font-bold" style={{ color: report.attendance.rate >= 90 ? 'var(--sem-success-text)' : 'var(--sem-warning-text)' }}>
                        {report.attendance.rate}%
                      </p>
                      <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Attendance</p>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      {wasSent && <Badge variant="success" size="sm">Sent</Badge>}
                      <button onClick={() => printReport(report.studentId)}
                        className="p-1.5 rounded" style={{ color: 'var(--t-text-secondary)' }} title="Print">
                        <Printer className="w-4 h-4" />
                      </button>
                      <button onClick={() => {}} className="p-1.5 rounded" style={{ color: 'var(--t-text-secondary)' }} title="Download PDF">
                        <Download className="w-4 h-4" />
                      </button>
                      <button onClick={() => setExpandedId(isExpanded ? null : report.studentId)}
                        style={{ color: 'var(--t-text-secondary)' }}>
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t space-y-4" style={{ borderColor: 'var(--t-border)' }}>
                    {/* Printable report */}
                    <div className="p-4 rounded-lg border" style={{ borderColor: 'var(--t-border)', background: 'var(--t-card-bg)' }}>
                      <div className="flex items-start justify-between mb-4">
                        <div>
                          <h2 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>
                            Progress Report — {period}
                          </h2>
                          <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                            Abraham Lincoln High School · Chicago Public Schools
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold" style={{ color: 'var(--t-text)' }}>{report.name}</p>
                          <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Grade {report.grade} · GPA: {report.gpa}</p>
                        </div>
                      </div>

                      {/* Courses */}
                      <table className="w-full text-sm mb-4">
                        <thead>
                          <tr style={{ borderBottom: '1px solid var(--t-border)' }}>
                            {['Course', 'Grade', 'Letter', 'Trend'].map(h => (
                              <th key={h} className="text-left py-1.5 px-2 font-medium" style={{ color: 'var(--t-text-secondary)' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {report.courses.map((c, i) => (
                            <tr key={i} style={{ borderBottom: '1px solid color-mix(in srgb, var(--t-border) 40%, transparent)' }}>
                              <td className="py-1.5 px-2" style={{ color: 'var(--t-text)' }}>{c.title}</td>
                              <td className="py-1.5 px-2" style={{ color: 'var(--t-text)' }}>{c.numeric}%</td>
                              <td className="py-1.5 px-2">
                                <Badge variant={c.numeric >= 90 ? 'success' : c.numeric >= 70 ? 'warning' : 'danger'} size="sm">
                                  {c.letter}
                                </Badge>
                              </td>
                              <td className="py-1.5 px-2">
                                {c.delta > 0 ? <TrendingUp   className="w-4 h-4" style={{ color: 'var(--sem-success-text)' }} /> :
                                 c.delta < 0 ? <TrendingDown className="w-4 h-4" style={{ color: 'var(--sem-danger-text)'  }} /> :
                                              <Minus         className="w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} />}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>

                      {/* Attendance summary */}
                      <div className="mb-4">
                        <h3 className="text-sm font-semibold mb-2" style={{ color: 'var(--t-text)' }}>Attendance</h3>
                        <div className="flex gap-4 text-sm mb-2">
                          <span style={{ color: 'var(--sem-success-text)' }}>Present: {report.attendance.present}</span>
                          <span style={{ color: 'var(--sem-danger-text)' }}>Absent: {report.attendance.absent}</span>
                          <span style={{ color: 'var(--sem-warning-text)' }}>Late: {report.attendance.late}</span>
                          <span style={{ color: 'var(--t-text-secondary)' }}>Rate: {report.attendance.rate}%</span>
                        </div>
                        <ProgressBar value={report.attendance.rate} max={100}
                          color={report.attendance.rate >= 90 ? 'var(--sem-success-text)' : 'var(--sem-warning-text)'} />
                      </div>

                      {/* Notes */}
                      <div className="space-y-2">
                        <div>
                          <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--t-text-secondary)' }}>TEACHER NOTES</p>
                          <p className="text-sm" style={{ color: 'var(--t-text)' }}>{report.behaviorNotes}</p>
                        </div>
                        <div>
                          <p className="text-xs font-semibold mb-0.5" style={{ color: 'var(--t-text-secondary)' }}>COUNSELOR SUMMARY</p>
                          <p className="text-sm" style={{ color: 'var(--t-text)' }}>{report.counselorSummary}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
