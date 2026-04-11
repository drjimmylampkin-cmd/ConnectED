import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Users, BookOpen, ClipboardList, TrendingUp } from 'lucide-react';
import { courses, assignments, courseGPA } from '../data/mockData';

export default function CourseDetail() {
  const { id } = useParams();
  const course = courses.find(c => c.id === id);

  if (!course) {
    return (
      <div className="p-6 text-center">
        <p className="text-gray-500">Course not found.</p>
        <Link to="/courses" className="text-[#003087] hover:underline mt-2 inline-block">← Back to Courses</Link>
      </div>
    );
  }

  const courseAssignments = assignments.filter(a => a.courseId === id);
  const gpa = courseGPA[id!];

  const statusColors: Record<string, string> = {
    pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
    submitted: 'text-blue-600 bg-blue-50 border-blue-200',
    graded: 'text-green-600 bg-green-50 border-green-200',
    missing: 'text-red-600 bg-red-50 border-red-200',
  };

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <Link to="/courses" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-5">
        <ArrowLeft className="w-4 h-4" />
        Back to Courses
      </Link>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mb-5">
        <div className="h-2" style={{ backgroundColor: course.color }} />
        <div className="p-6">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-4">
              <div
                className="w-16 h-16 rounded-xl flex items-center justify-center text-white font-bold text-lg"
                style={{ backgroundColor: course.color }}
              >
                {course.subject.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{course.title}</h1>
                <p className="text-gray-500">{course.subject} · {course.grade} Grade</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold" style={{ color: course.color }}>{gpa}%</div>
              <div className="text-sm text-gray-400">Current Grade</div>
            </div>
          </div>

          <p className="text-gray-600 mb-6">{course.description}</p>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-gray-500 text-xs mb-1">
                <Users className="w-3.5 h-3.5" /> Teacher
              </div>
              <div className="text-sm font-medium text-gray-900">{course.teacher}</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-gray-500 text-xs mb-1">
                <Users className="w-3.5 h-3.5" /> Students
              </div>
              <div className="text-sm font-medium text-gray-900">{course.students}</div>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-gray-500 text-xs mb-1">
                <TrendingUp className="w-3.5 h-3.5" /> Progress
              </div>
              <div className="text-sm font-medium text-gray-900">{course.progress}%</div>
            </div>
          </div>

          <div className="mt-4 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${course.progress}%`, backgroundColor: course.color }}
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#003087]" />
            Assignments ({courseAssignments.length})
          </h2>
        </div>
        <div className="divide-y divide-gray-50">
          {courseAssignments.map(a => (
            <div key={a.id} className="flex items-center justify-between px-5 py-4">
              <div>
                <div className="text-sm font-medium text-gray-900">{a.title}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  Due: {new Date(a.dueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  {' · '}{a.type}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {a.grade !== undefined && (
                  <span className="text-sm font-semibold text-gray-700">
                    {a.grade}/{a.maxGrade}
                  </span>
                )}
                <span className={`text-xs px-2.5 py-1 rounded-full border font-medium capitalize ${statusColors[a.status]}`}>
                  {a.status}
                </span>
              </div>
            </div>
          ))}
          {courseAssignments.length === 0 && (
            <div className="px-5 py-8 text-center text-gray-400 text-sm">
              No assignments for this course yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
