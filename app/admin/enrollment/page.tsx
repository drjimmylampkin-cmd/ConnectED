'use client';

import { useState, useCallback } from 'react';
import {
  Users, Search, Plus, Minus, ArrowRight, GraduationCap,
  CheckCircle, AlertTriangle, ChevronDown,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { mockData } from '@/lib/data/generators';

interface SectionStudent {
  studentId: string;
  name: string;
  grade: string;
  gpa: number;
}

interface Section {
  id: string;
  courseTitle: string;
  period: number;
  teacherName: string;
  color: string;
  capacity: number;
  students: SectionStudent[];
}

function buildSections(): Section[] {
  const courses = mockData.courses.slice(0, 6);
  const students = mockData.students.slice(0, 30);
  return courses.map((c, ci) => {
    const assigned = students.slice(ci * 4, ci * 4 + 6).map(s => ({
      studentId: s.id,
      name: `${s.firstName} ${s.lastName}`,
      grade: s.grade,
      gpa: +(2.5 + Math.random() * 1.5).toFixed(2),
    }));
    return {
      id: c.id,
      courseTitle: c.title,
      period: c.period,
      teacherName: c.teacherName,
      color: c.color,
      capacity: 30,
      students: assigned,
    };
  });
}

const ALL_STUDENTS: SectionStudent[] = mockData.students.slice(0, 30).map(s => ({
  studentId: s.id,
  name: `${s.firstName} ${s.lastName}`,
  grade: s.grade,
  gpa: +(2.5 + Math.random() * 1.5).toFixed(2),
}));

export default function EnrollmentManagerPage() {
  const [sections, setSections]           = useState<Section[]>(buildSections);
  const [selectedSection, setSelectedSection] = useState<string | null>(null);
  const [search, setSearch]               = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [dragStudentId, setDragStudentId] = useState<string | null>(null);
  const [dragFromSection, setDragFromSection] = useState<string | null>(null);
  const [saved, setSaved]                 = useState(false);

  const section = sections.find(s => s.id === selectedSection);

  const enrolledIds = new Set(
    sections.flatMap(s => s.students.map(st => st.studentId))
  );

  const unenrolledStudents = ALL_STUDENTS.filter(
    s => !enrolledIds.has(s.studentId) && s.name.toLowerCase().includes(studentSearch.toLowerCase())
  );

  const filteredSections = sections.filter(s =>
    s.courseTitle.toLowerCase().includes(search.toLowerCase()) ||
    s.teacherName.toLowerCase().includes(search.toLowerCase())
  );

  function addToSection(sectionId: string, student: SectionStudent) {
    setSaved(false);
    setSections(prev => prev.map(s =>
      s.id === sectionId && s.students.length < s.capacity && !s.students.find(st => st.studentId === student.studentId)
        ? { ...s, students: [...s.students, student] }
        : s
    ));
  }

  function removeFromSection(sectionId: string, studentId: string) {
    setSaved(false);
    setSections(prev => prev.map(s =>
      s.id === sectionId ? { ...s, students: s.students.filter(st => st.studentId !== studentId) } : s
    ));
  }

  function moveStudent(fromSectionId: string, toSectionId: string, studentId: string) {
    const fromSection = sections.find(s => s.id === fromSectionId);
    const student = fromSection?.students.find(st => st.studentId === studentId);
    if (!student) return;
    setSaved(false);
    setSections(prev => prev.map(s => {
      if (s.id === fromSectionId) return { ...s, students: s.students.filter(st => st.studentId !== studentId) };
      if (s.id === toSectionId && s.students.length < s.capacity) return { ...s, students: [...s.students, student] };
      return s;
    }));
  }

  // Drag handlers
  function onDragStart(studentId: string, fromSectionId: string | null) {
    setDragStudentId(studentId);
    setDragFromSection(fromSectionId);
  }

  function onDropOnSection(toSectionId: string) {
    if (!dragStudentId) return;
    if (dragFromSection) {
      moveStudent(dragFromSection, toSectionId, dragStudentId);
    } else {
      const student = unenrolledStudents.find(s => s.studentId === dragStudentId);
      if (student) addToSection(toSectionId, student);
    }
    setDragStudentId(null);
    setDragFromSection(null);
  }

  function onDropOnUnrolled() {
    if (!dragStudentId || !dragFromSection) return;
    removeFromSection(dragFromSection, dragStudentId);
    setDragStudentId(null);
    setDragFromSection(null);
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <GraduationCap className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            Enrollment Manager
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Drag and drop students between course sections
          </p>
        </div>
        <div className="flex items-center gap-2">
          {saved && <CheckCircle className="w-5 h-5" style={{ color: 'var(--sem-success-text)' }} />}
          <button
            onClick={() => setSaved(true)}
            className="px-4 py-2 rounded-lg text-sm font-medium text-white"
            style={{ background: 'var(--accent)' }}
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Unrolled students pool */}
        <div
          onDragOver={e => e.preventDefault()}
          onDrop={onDropOnUnrolled}
        >
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
                  Unassigned Students
                  <Badge variant="warning" size="sm" className="ml-2">{unenrolledStudents.length}</Badge>
                </h2>
              </div>
              <div className="relative mt-2">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5" style={{ color: 'var(--t-text-secondary)' }} />
                <input value={studentSearch} onChange={e => setStudentSearch(e.target.value)}
                  placeholder="Search students…"
                  className="w-full pl-7 pr-3 py-1.5 rounded text-xs border outline-none"
                  style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-1 max-h-80 overflow-y-auto">
                {unenrolledStudents.length === 0 ? (
                  <p className="text-xs text-center py-4" style={{ color: 'var(--t-text-secondary)' }}>
                    All students enrolled
                  </p>
                ) : (
                  unenrolledStudents.map(s => (
                    <div
                      key={s.studentId}
                      draggable
                      onDragStart={() => onDragStart(s.studentId, null)}
                      className="flex items-center justify-between p-2 rounded-lg border cursor-grab active:cursor-grabbing"
                      style={{ borderColor: 'var(--t-border)', background: 'var(--t-card-bg)' }}
                    >
                      <div>
                        <p className="text-xs font-medium" style={{ color: 'var(--t-text)' }}>{s.name}</p>
                        <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Gr. {s.grade} · GPA {s.gpa}</p>
                      </div>
                      <Users className="w-3.5 h-3.5" style={{ color: 'var(--t-text-secondary)' }} />
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Section list + detail */}
        <div className="lg:col-span-2 space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search sections…"
              className="w-full pl-9 pr-3 py-2 rounded-lg text-sm border outline-none"
              style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }} />
          </div>

          {filteredSections.map(sec => {
            const isSelected = selectedSection === sec.id;
            const fillPct = Math.round(sec.students.length / sec.capacity * 100);
            const isOver = sec.students.length >= sec.capacity;

            return (
              <div
                key={sec.id}
                onDragOver={e => e.preventDefault()}
                onDrop={() => onDropOnSection(sec.id)}
              >
                <Card>
                  <CardContent>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-3 h-10 rounded-full flex-shrink-0" style={{ background: sec.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{sec.courseTitle}</p>
                            <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                              Period {sec.period} · {sec.teacherName}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={isOver ? 'danger' : fillPct > 80 ? 'warning' : 'success'} size="sm">
                              {sec.students.length}/{sec.capacity}
                            </Badge>
                            <button onClick={() => setSelectedSection(isSelected ? null : sec.id)}
                              style={{ color: 'var(--t-text-secondary)' }}>
                              <ChevronDown className={`w-4 h-4 transition-transform ${isSelected ? 'rotate-180' : ''}`} />
                            </button>
                          </div>
                        </div>
                        <div className="mt-1.5">
                          <div className="w-full h-1.5 rounded-full" style={{ background: 'var(--t-border)' }}>
                            <div className="h-full rounded-full transition-all"
                              style={{ width: `${Math.min(fillPct, 100)}%`, background: isOver ? 'var(--sem-danger-text)' : sec.color }} />
                          </div>
                        </div>
                      </div>
                    </div>

                    {isSelected && (
                      <div className="pt-3 border-t" style={{ borderColor: 'var(--t-border)' }}>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto">
                          {sec.students.map(st => (
                            <div
                              key={st.studentId}
                              draggable
                              onDragStart={() => onDragStart(st.studentId, sec.id)}
                              className="flex items-center justify-between p-2 rounded-lg border cursor-grab"
                              style={{ borderColor: 'var(--t-border)', background: 'var(--t-card-bg)' }}
                            >
                              <div className="min-w-0">
                                <p className="text-xs font-medium truncate" style={{ color: 'var(--t-text)' }}>{st.name}</p>
                                <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>Gr. {st.grade}</p>
                              </div>
                              <button onClick={() => removeFromSection(sec.id, st.studentId)}
                                className="ml-1 flex-shrink-0" style={{ color: 'var(--sem-danger-text)' }}>
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}

                          {/* Add from unassigned quick picker */}
                          {unenrolledStudents.slice(0, 3).map(s => (
                            <button
                              key={s.studentId}
                              onClick={() => addToSection(sec.id, s)}
                              disabled={isOver}
                              className="flex items-center gap-1 p-2 rounded-lg border border-dashed text-xs disabled:opacity-40"
                              style={{ borderColor: 'var(--accent)', color: 'var(--accent)' }}
                            >
                              <Plus className="w-3 h-3" /> {s.name.split(' ')[0]}
                            </button>
                          ))}
                        </div>
                        <p className="text-xs mt-2" style={{ color: 'var(--t-text-secondary)' }}>
                          Drag students here or use + to add from unassigned pool
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
