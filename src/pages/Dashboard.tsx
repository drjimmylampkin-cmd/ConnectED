import { Link } from 'react-router-dom';
import {
  BookOpen, ClipboardList, AlertTriangle, TrendingUp,
  Calendar, Bell, ArrowRight, CheckCircle2, Clock,
} from 'lucide-react';
import { courses, assignments, announcements, courseGPA, currentUser } from '../data/mockData';

function StatCard({ icon: Icon, label, value, color, to }: {
  icon: React.ElementType; label: string; value: string | number; color: string; to: string;
}) {
  return (
    <Link to={to} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 flex items-center gap-4 hover:shadow-md transition-shadow">
      <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${color}`}>
        <Icon className="w-6 h-6 text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900">{value}</div>
        <div className="text-sm text-gray-500">{label}</div>
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const pending = assignments.filter(a => a.status === 'pending');
  const missing = assignments.filter(a => a.status === 'missing');
  const upcoming = assignments
    .filter(a => a.status === 'pending' || a.status === 'missing')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
    .slice(0, 4);

  const avgGpa = Math.round(
    Object.values(courseGPA).reduce((s, v) => s + v, 0) / Object.values(courseGPA).length
  );

  const statusColors: Record<string, string> = {
    pending: 'text-yellow-600 bg-yellow-50',
    submitted: 'text-blue-600 bg-blue-50',
    graded: 'text-green-600 bg-green-50',
    missing: 'text-red-600 bg-red-50',
  };

  const typeIcons: Record<string, React.ElementType> = {
    homework: ClipboardList,
    quiz: CheckCircle2,
    test: AlertTriangle,
    project: BookOpen,
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Good morning, {currentUser.name.split(' ')[0]}!
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {currentUser.school} · {currentUser.grade} Grade · Friday, April 11, 2026
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard icon={BookOpen} label="Active Courses" value={courses.length} color="bg-[#003087]" to="/courses" />
        <StatCard icon={ClipboardList} label="Due This Week" value={pending.length} color="bg-[#C8102E]" to="/assignments" />
        <StatCard icon={AlertTriangle} label="Missing" value={missing.length} color="bg-orange-500" to="/assignments" />
        <StatCard icon={TrendingUp} label="Overall Grade" value={`${avgGpa}%`} color="bg-green-600" to="/grades" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#003087]" />
                Upcoming Assignments
              </h2>
              <Link to="/assignments" className="text-xs text-[#003087] hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {upcoming.map(a => {
                const Icon = typeIcons[a.type] || ClipboardList;
                const dueDate = new Date(a.dueDate);
                const today = new Date('2026-04-11');
                const daysLeft = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
                return (
                  <div key={a.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-gray-50 transition-colors">
                    <div className="w-8 h-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-gray-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">{a.title}</div>
                      <div className="text-xs text-gray-500">{a.courseName} · {a.type}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className={`text-xs font-medium px-2 py-0.5 rounded-full ${statusColors[a.status]}`}>
                        {a.status}
                      </div>
                      <div className={`text-xs mt-1 ${daysLeft <= 1 ? 'text-red-500' : 'text-gray-400'}`}>
                        {daysLeft === 0 ? 'Due today' : daysLeft < 0 ? `${Math.abs(daysLeft)}d overdue` : `${daysLeft}d left`}
                      </div>
                    </div>
                  </div>
                );
              })}
              {upcoming.length === 0 && (
                <div className="px-5 py-8 text-center text-gray-400 text-sm">
                  No upcoming assignments!
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#003087]" />
                My Courses
              </h2>
              <Link to="/courses" className="text-xs text-[#003087] hover:underline flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 p-4">
              {courses.slice(0, 4).map(c => (
                <Link
                  key={c.id}
                  to={`/courses/${c.id}`}
                  className="flex items-center gap-3 p-3 rounded-lg border border-gray-100 hover:border-gray-200 hover:shadow-sm transition-all"
                >
                  <div
                    className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
                    style={{ backgroundColor: c.color }}
                  >
                    {c.subject.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-gray-900 truncate">{c.title}</div>
                    <div className="text-xs text-gray-500 truncate">{c.teacher}</div>
                    <div className="mt-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${c.progress}%`, backgroundColor: c.color }}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#003087]" />
                Announcements
              </h2>
              <Link to="/announcements" className="text-xs text-[#003087] hover:underline flex items-center gap-1">
                All <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            <div className="divide-y divide-gray-50">
              {announcements.slice(0, 3).map(a => (
                <div key={a.id} className="px-5 py-3.5">
                  <div className="flex items-start gap-2 mb-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 mt-0.5 ${
                      a.type === 'district' ? 'bg-blue-50 text-blue-600' :
                      a.type === 'school' ? 'bg-green-50 text-green-600' :
                      'bg-purple-50 text-purple-600'
                    }`}>
                      {a.type}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-gray-900">{a.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5 line-clamp-2">{a.body}</div>
                  <div className="flex items-center gap-1 mt-1.5 text-xs text-gray-400">
                    <Clock className="w-3 h-3" />
                    {a.date}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-[#003087] to-[#0047bd] rounded-xl p-5 text-white">
            <div className="text-xs font-medium text-blue-200 mb-1">CURRENT GPA</div>
            <div className="text-4xl font-bold">{avgGpa}%</div>
            <div className="text-blue-200 text-sm mt-1">B+ Average</div>
            <Link
              to="/grades"
              className="mt-4 flex items-center gap-1 text-sm text-white/80 hover:text-white"
            >
              View detailed grades <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
