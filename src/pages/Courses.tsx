import { Link } from 'react-router-dom';
import { Users, Clock, TrendingUp } from 'lucide-react';
import { courses, courseGPA } from '../data/mockData';

export default function Courses() {
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Courses</h1>
        <p className="text-gray-500 text-sm mt-1">Spring 2026 · Lincoln Park High School</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map(course => {
          const gpa = courseGPA[course.id];
          return (
            <Link
              key={course.id}
              to={`/courses/${course.id}`}
              className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="h-2" style={{ backgroundColor: course.color }} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold text-sm"
                    style={{ backgroundColor: course.color }}
                  >
                    {course.subject.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="text-sm font-bold text-gray-700">{gpa}%</span>
                </div>

                <h3 className="font-semibold text-gray-900 mb-0.5">{course.title}</h3>
                <p className="text-sm text-gray-500 mb-3">{course.teacher}</p>
                <p className="text-xs text-gray-400 mb-4 line-clamp-2">{course.description}</p>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Progress</span>
                    <span>{course.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${course.progress}%`, backgroundColor: course.color }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-4 text-xs text-gray-400">
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {course.students} students
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {course.nextClass}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
