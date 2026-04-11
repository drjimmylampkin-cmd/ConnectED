import { useState } from 'react';
import { Bell, GraduationCap, School, BookOpen } from 'lucide-react';
import { announcements } from '../data/mockData';

const typeConfig = {
  district: { label: 'District', color: 'bg-blue-50 text-blue-600 border-blue-100', icon: GraduationCap, border: 'border-l-blue-400' },
  school: { label: 'School', color: 'bg-green-50 text-green-600 border-green-100', icon: School, border: 'border-l-green-400' },
  course: { label: 'Course', color: 'bg-purple-50 text-purple-600 border-purple-100', icon: BookOpen, border: 'border-l-purple-400' },
};

export default function Announcements() {
  const [filter, setFilter] = useState<'all' | 'district' | 'school' | 'course'>('all');

  const filtered = announcements.filter(a => filter === 'all' || a.type === filter);

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
        <p className="text-gray-500 text-sm mt-1">Stay up to date with school and course news</p>
      </div>

      <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
        {(['all', 'district', 'school', 'course'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === f
                ? 'bg-[#003087] text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
            {' '}({f === 'all' ? announcements.length : announcements.filter(a => a.type === f).length})
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {filtered.map(a => {
          const config = typeConfig[a.type];
          const Icon = config.icon;
          return (
            <div
              key={a.id}
              className={`bg-white rounded-xl shadow-sm border border-gray-100 border-l-4 ${config.border} p-5 hover:shadow-md transition-shadow`}
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-center gap-2">
                  <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border font-medium ${config.color}`}>
                    <Icon className="w-3 h-3" />
                    {config.label}
                  </span>
                  {a.courseName && (
                    <span className="text-xs text-gray-400">· {a.courseName}</span>
                  )}
                </div>
                <span className="text-xs text-gray-400 shrink-0">{a.date}</span>
              </div>
              <h3 className="font-semibold text-gray-900 mb-1.5">{a.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{a.body}</p>
              <div className="mt-3 text-xs text-gray-400 flex items-center gap-1">
                <Bell className="w-3 h-3" />
                Posted by {a.author}
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="text-center py-12 text-gray-400 text-sm bg-white rounded-xl border border-gray-100">
            No announcements in this category.
          </div>
        )}
      </div>
    </div>
  );
}
