import { courses, grades, courseGPA } from '../data/mockData';
import { TrendingUp, Award } from 'lucide-react';

function getLetterGrade(pct: number) {
  if (pct >= 97) return 'A+';
  if (pct >= 93) return 'A';
  if (pct >= 90) return 'A-';
  if (pct >= 87) return 'B+';
  if (pct >= 83) return 'B';
  if (pct >= 80) return 'B-';
  if (pct >= 77) return 'C+';
  if (pct >= 73) return 'C';
  if (pct >= 70) return 'C-';
  if (pct >= 67) return 'D+';
  if (pct >= 60) return 'D';
  return 'F';
}

function getGradeColor(pct: number) {
  if (pct >= 90) return 'text-green-600';
  if (pct >= 80) return 'text-blue-600';
  if (pct >= 70) return 'text-yellow-600';
  return 'text-red-600';
}

function getBarColor(pct: number) {
  if (pct >= 90) return 'bg-green-500';
  if (pct >= 80) return 'bg-blue-500';
  if (pct >= 70) return 'bg-yellow-500';
  return 'bg-red-500';
}

export default function Grades() {
  const avgGpa = Math.round(
    Object.values(courseGPA).reduce((s, v) => s + v, 0) / Object.values(courseGPA).length
  );

  const typeColors: Record<string, string> = {
    homework: 'bg-blue-50 text-blue-600',
    quiz: 'bg-purple-50 text-purple-600',
    test: 'bg-red-50 text-red-600',
    project: 'bg-green-50 text-green-600',
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Grades</h1>
        <p className="text-gray-500 text-sm mt-1">Spring 2026 Academic Performance</p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-gradient-to-br from-[#003087] to-[#0047bd] text-white rounded-xl p-5 sm:col-span-1">
          <div className="flex items-center gap-2 mb-2">
            <Award className="w-5 h-5 text-[#F5A800]" />
            <span className="text-sm text-blue-200">Overall GPA</span>
          </div>
          <div className="text-4xl font-bold">{avgGpa}%</div>
          <div className="text-blue-200 text-sm">{getLetterGrade(avgGpa)}</div>
        </div>
        <div className="bg-white rounded-xl p-5 border border-gray-100 shadow-sm sm:col-span-2">
          <div className="text-sm font-medium text-gray-500 mb-3">Course Grade Summary</div>
          <div className="space-y-2">
            {courses.map(c => {
              const gpa = courseGPA[c.id];
              return (
                <div key={c.id} className="flex items-center gap-2">
                  <div className="w-24 text-xs text-gray-500 truncate shrink-0">{c.title}</div>
                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${getBarColor(gpa)}`}
                      style={{ width: `${gpa}%` }}
                    />
                  </div>
                  <div className={`text-xs font-bold w-8 text-right ${getGradeColor(gpa)}`}>{getLetterGrade(gpa)}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-5">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#003087]" />
            Course Grades
          </h2>
        </div>
        <div className="divide-y divide-gray-50">
          {courses.map(c => {
            const gpa = courseGPA[c.id];
            return (
              <div key={c.id} className="flex items-center justify-between px-5 py-4">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-xs"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.subject.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <div className="text-sm font-medium text-gray-900">{c.title}</div>
                    <div className="text-xs text-gray-500">{c.teacher}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-lg font-bold ${getGradeColor(gpa)}`}>{gpa}%</div>
                  <div className="text-xs text-gray-400">{getLetterGrade(gpa)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Recent Graded Work</h2>
        </div>
        <div className="divide-y divide-gray-50">
          {grades.map(g => {
            const pct = Math.round((g.grade / g.maxGrade) * 100);
            return (
              <div key={g.assignmentId} className="flex items-center justify-between px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${typeColors[g.type]}`}>
                    {g.type}
                  </span>
                  <div>
                    <div className="text-sm font-medium text-gray-900">{g.assignmentTitle}</div>
                    <div className="text-xs text-gray-400">{g.courseName} · {g.date}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-bold ${getGradeColor(pct)}`}>{g.grade}/{g.maxGrade}</div>
                  <div className="text-xs text-gray-400">{pct}%</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
