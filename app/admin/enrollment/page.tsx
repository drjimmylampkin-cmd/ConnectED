'use client';

import { useState, useEffect, useRef } from 'react';
import { Users, Search, ChevronDown, Plus, X, Check, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { trackClient } from '@/lib/analytics/track';

interface Course {
  id: string;
  title: string;
  code: string;
  capacity: number;
  enrolled: number;
  teacherName: string;
  period: string;
}

interface Student {
  id: string;
  firstName: string;
  lastName: string;
  grade: string;
  enrolledCourseIds: string[];
}

const DEMO_COURSES: Course[] = [
  { id: 'c-1', title: 'AP English Literature',   code: 'ENG401',  capacity: 25, enrolled: 22, teacherName: 'Ms. Carter',   period: '1st' },
  { id: 'c-2', title: 'Algebra II',              code: 'MATH302', capacity: 30, enrolled: 28, teacherName: 'Mr. Okafor',   period: '2nd' },
  { id: 'c-3', title: 'AP US History',           code: 'HIST401', capacity: 25, enrolled: 20, teacherName: 'Ms. Nguyen',   period: '3rd' },
  { id: 'c-4', title: 'Chemistry',               code: 'SCI301',  capacity: 24, enrolled: 24, teacherName: 'Dr. Patel',    period: '4th' },
  { id: 'c-5', title: 'Spanish III',             code: 'SPAN303', capacity: 20, enrolled: 14, teacherName: 'Ms. Delgado',  period: '5th' },
  { id: 'c-6', title: 'Studio Art',              code: 'ART201',  capacity: 18, enrolled: 10, teacherName: 'Mr. Thomas',   period: '6th' },
];

const DEMO_STUDENTS: Student[] = [
  { id: 'st-1', firstName: 'Jordan',  lastName: 'Williams', grade: '11', enrolledCourseIds: ['c-1', 'c-2', 'c-3'] },
  { id: 'st-2', firstName: 'Amara',   lastName: 'Johnson',  grade: '11', enrolledCourseIds: ['c-1', 'c-3', 'c-5'] },
  { id: 'st-3', firstName: 'Carlos',  lastName: 'Rivera',   grade: '10', enrolledCourseIds: ['c-2', 'c-4'] },
  { id: 'st-4', firstName: 'Priya',   lastName: 'Nair',     grade: '12', enrolledCourseIds: ['c-1', 'c-2', 'c-3', 'c-4'] },
  { id: 'st-5', firstName: 'Marcus',  lastName: 'Lee',      grade: '10', enrolledCourseIds: ['c-2', 'c-6'] },
  { id: 'st-6', firstName: 'Sofia',   lastName: 'Reyes',    grade: '11', enrolledCourseIds: ['c-1', 'c-5', 'c-6'] },
  { id: 'st-7', firstName: 'Elijah',  lastName: 'Brown',    grade: '12', enrolledCourseIds: ['c-3', 'c-4'] },
  { id: 'st-8', firstName: 'Mei',     lastName: 'Zhang',    grade: '9',  enrolledCourseIds: ['c-2', 'c-5'] },
];

function CapacityBar({ enrolled, capacity }: { enrolled: number; capacity: number }) {
  const pct   = Math.min(100, (enrolled / capacity) * 100);
  const color = pct >= 100 ? 'var(--sem-danger-text)' : pct >= 85 ? 'var(--sem-warning-text)' : 'var(--sem-success-text)';
  const bg    = pct >= 100 ? 'var(--sem-danger-bg)'  : pct >= 85 ? 'var(--sem-warning-bg)'  : 'var(--sem-success-bg)';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--t-border)' }}>
        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: color }} />
      </div>
      <span className="text-xs font-medium shrink-0" style={{ color }}>
        {enrolled}/{capacity}
      </span>
    </div>
  );
}

export default function EnrollmentPage() {
  const [courses, setCourses]     = useState<Course[]>([]);
  const [students, setStudents]   = useState<Student[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [studentSearch, setStudentSearch]   = useState('');
  const [courseSearch,  setCourseSearch]    = useState('');
  const [saving, setSaving]       = useState<string | null>(null);
  const [flashId, setFlashId]     = useState<string | null>(null);
  const [mutError, setMutError]   = useState<string | null>(null);
  const dragRef  = useRef<string | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'admin/enrollment' });
    fetch('/api/admin/courses?limit=50')
      .then(r => r.ok ? r.json() : null)
      .then(d => { const list = d?.data?.courses ?? DEMO_COURSES; setCourses(list); setSelectedCourse(list[0] ?? null); })
      .catch(() => { setCourses(DEMO_COURSES); setSelectedCourse(DEMO_COURSES[0]); });
    fetch('/api/admin/users?role=student&limit=200')
      .then(r => r.ok ? r.json() : null)
      .then(d => setStudents(d?.data?.users ?? DEMO_STUDENTS))
      .catch(() => setStudents(DEMO_STUDENTS));
  }, []);

  async function enroll(studentId: string, courseId: string) {
    setSaving(studentId);
    setMutError(null);
    try {
      const res = await fetch('/api/admin/enrollment', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ studentId, courseId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setMutError((d as { error?: string }).error ?? 'Failed to enroll student.');
        return;
      }
      setStudents(prev => prev.map(s =>
        s.id === studentId ? { ...s, enrolledCourseIds: [...s.enrolledCourseIds, courseId] } : s
      ));
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, enrolled: c.enrolled + 1 } : c));
      setFlashId(studentId);
      setTimeout(() => setFlashId(null), 1500);
      trackClient('enrollment.add', { studentId, courseId });
    } catch {
      setMutError('Network error. Please try again.');
    } finally {
      setSaving(null);
    }
  }

  async function unenroll(studentId: string, courseId: string) {
    setSaving(`${studentId}-remove`);
    setMutError(null);
    try {
      const res = await fetch('/api/admin/enrollment', {
        method:  'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ studentId, courseId }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setMutError((d as { error?: string }).error ?? 'Failed to unenroll student.');
        return;
      }
      setStudents(prev => prev.map(s =>
        s.id === studentId ? { ...s, enrolledCourseIds: s.enrolledCourseIds.filter(id => id !== courseId) } : s
      ));
      setCourses(prev => prev.map(c => c.id === courseId ? { ...c, enrolled: Math.max(0, c.enrolled - 1) } : c));
      trackClient('enrollment.remove', { studentId, courseId });
    } catch {
      setMutError('Network error. Please try again.');
    } finally {
      setSaving(null);
    }
  }

  const filteredCourses  = courses.filter(c => `${c.title} ${c.code}`.toLowerCase().includes(courseSearch.toLowerCase()));
  const filteredStudents = students.filter(s => `${s.firstName} ${s.lastName}`.toLowerCase().includes(studentSearch.toLowerCase()));
  const enrolledIds      = selectedCourse ? students.filter(s => s.enrolledCourseIds.includes(selectedCourse.id)).map(s => s.id) : [];

  function handleDrop(e: React.DragEvent, courseId: string) {
    e.preventDefault();
    const studentId = dragRef.current;
    if (!studentId) return;
    const student = students.find(s => s.id === studentId);
    if (!student || student.enrolledCourseIds.includes(courseId)) return;
    const course = courses.find(c => c.id === courseId);
    if (!course || course.enrolled >= course.capacity) return;
    void enroll(studentId, courseId);
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Users className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Enrollment Manager
        </h1>
      </div>

      {mutError && <Alert variant="danger" onDismiss={() => setMutError(null)}>{mutError}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Course list */}
        <div>
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>Courses</h2>
            </CardHeader>
            <CardContent className="p-3 space-y-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--t-text-muted)' }} />
                <input value={courseSearch} onChange={e => setCourseSearch(e.target.value)}
                  placeholder="Filter courses…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
              </div>
              {filteredCourses.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCourse(c)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={e => handleDrop(e, c.id)}
                  className="w-full text-left p-3 rounded-xl transition-colors"
                  style={{
                    background:  selectedCourse?.id === c.id ? 'var(--t-accent-light)' : 'var(--t-surface-alt)',
                    border:      `1px solid ${selectedCourse?.id === c.id ? 'var(--accent)' : 'var(--t-border)'}`,
                  }}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold" style={{ color: 'var(--t-text)' }}>{c.title}</span>
                    {c.enrolled >= c.capacity && (
                      <AlertTriangle className="w-3.5 h-3.5" style={{ color: 'var(--sem-danger-text)' }} />
                    )}
                  </div>
                  <p className="text-[11px] mb-1.5" style={{ color: 'var(--t-text-muted)' }}>{c.code} · {c.period} period · {c.teacherName}</p>
                  <CapacityBar enrolled={c.enrolled} capacity={c.capacity} />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Enrolled students for selected course */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
                  {selectedCourse
                    ? `${selectedCourse.title} — ${enrolledIds.length} enrolled`
                    : 'Select a course'}
                </h2>
                {selectedCourse && (
                  <span className="text-xs px-2 py-0.5 rounded-full"
                    style={{
                      background: selectedCourse.enrolled >= selectedCourse.capacity ? 'var(--sem-danger-bg)' : 'var(--sem-success-bg)',
                      color:      selectedCourse.enrolled >= selectedCourse.capacity ? 'var(--sem-danger-text)' : 'var(--sem-success-text)',
                    }}>
                    {selectedCourse.capacity - selectedCourse.enrolled} seats available
                  </span>
                )}
              </div>
            </CardHeader>
            <CardContent className="p-3 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--t-text-muted)' }} />
                <input value={studentSearch} onChange={e => setStudentSearch(e.target.value)}
                  placeholder="Search students…"
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
              </div>

              <div className="space-y-1.5 max-h-[60vh] overflow-y-auto">
                {filteredStudents.map(student => {
                  const isEnrolled = selectedCourse ? student.enrolledCourseIds.includes(selectedCourse.id) : false;
                  const isSaving   = saving === student.id || saving === `${student.id}-remove`;
                  const isFlash    = flashId === student.id;
                  const atCapacity = selectedCourse ? selectedCourse.enrolled >= selectedCourse.capacity && !isEnrolled : false;
                  return (
                    <div
                      key={student.id}
                      draggable
                      onDragStart={() => { dragRef.current = student.id; }}
                      onDragEnd={() => { dragRef.current = null; }}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all"
                      style={{
                        background:  isFlash ? 'var(--sem-success-bg)' : isEnrolled ? 'var(--t-accent-light)' : 'var(--t-surface-alt)',
                        border:      `1px solid ${isEnrolled ? 'var(--accent)' : 'var(--t-border)'}`,
                        cursor:      'grab',
                        opacity:     atCapacity ? 0.5 : 1,
                      }}>
                      <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0"
                        style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                        {student.firstName[0]}{student.lastName[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate" style={{ color: 'var(--t-text)' }}>
                          {student.lastName}, {student.firstName}
                        </p>
                        <p className="text-[11px]" style={{ color: 'var(--t-text-muted)' }}>
                          Grade {student.grade} · {student.enrolledCourseIds.length} courses
                        </p>
                      </div>
                      {selectedCourse && (
                        isEnrolled ? (
                          <button
                            onClick={() => unenroll(student.id, selectedCourse.id)}
                            disabled={isSaving}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                            style={{ background: 'var(--sem-danger-bg)', color: 'var(--sem-danger-text)', border: '1px solid var(--sem-danger-text)' }}>
                            <X className="w-3 h-3" />
                            {isSaving ? '…' : 'Remove'}
                          </button>
                        ) : (
                          <button
                            onClick={() => enroll(student.id, selectedCourse.id)}
                            disabled={isSaving || atCapacity}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50"
                            style={{ background: 'var(--sem-success-bg)', color: 'var(--sem-success-text)', border: '1px solid var(--sem-success-text)' }}>
                            <Plus className="w-3 h-3" />
                            {isSaving ? '…' : atCapacity ? 'Full' : 'Enroll'}
                          </button>
                        )
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-center" style={{ color: 'var(--t-text-muted)' }}>
                Drag students onto a course card to enroll
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
