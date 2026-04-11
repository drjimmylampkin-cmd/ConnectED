import { useState } from 'react';
import { ClipboardList, CheckCircle2, AlertTriangle, BookOpen, Search } from 'lucide-react';
import { assignments } from '../data/mockData';

const statusColors: Record<string, string> = {
  pending: 'text-yellow-600 bg-yellow-50 border-yellow-200',
  submitted: 'text-blue-600 bg-blue-50 border-blue-200',
  graded: 'text-green-600 bg-green-50 border-green-200',
  missing: 'text-red-600 bg-red-50 border-red-200',
};

const typeIcons: Record<string, React.ElementType> = {
  homework: ClipboardList,
  quiz: CheckCircle2,
  test: AlertTriangle,
  project: BookOpen,
};

const typeColors: Record<string, string> = {
  homework: 'bg-blue-50 text-blue-600',
  quiz: 'bg-purple-50 text-purple-600',
  test: 'bg-red-50 text-red-600',
  project: 'bg-green-50 text-green-600',
};

export default function Assignments() {
  const [filter, setFilter] = useState<'all' | 'pending' | 'submitted' | 'graded' | 'missing'>('all');
  const [search, setSearch] = useState('');

  const filtered = assignments.filter(a => {
    if (filter !== 'all' && a.status !== filter) return false;
    if (search && !a.title.toLowerCase().includes(search.toLowerCase()) &&
        !a.courseName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

  const counts = {
    all: assignments.length,
    pending: assignments.filter(a => a.status === 'pending').length,
    submitted: assignments.filter(a => a.status === 'submitted').length,
    graded: assignments.filter(a => a.status === 'graded').length,
    missing: assignments.filter(a => a.status === 'missing').length,
  };

  const today = new Date('2026-04-11');

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Assignments</h1>
        <p className="text-gray-500 text-sm mt-1">Track your work and deadlines</p>
      </div>

      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {(['all', 'pending', 'submitted', 'graded', 'missing'] as const).map(s => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              filter === s
                ? 'bg-[#003087] text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300'
            }`}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)} ({counts[s]})
          </button>
        ))}
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Search assignments..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#003087]/20 focus:border-[#003087]"
        />
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="divide-y divide-gray-50">
          {filtered.map(a => {
            const Icon = typeIcons[a.type] || ClipboardList;
            const dueDate = new Date(a.dueDate);
            const daysLeft = Math.ceil((dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
            const formattedDate = dueDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

            return (
              <div key={a.id} className="flex items-center gap-4 px-5 py-4 hover:bg-gray-50 transition-colors">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${typeColors[a.type]}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium text-gray-900 truncate">{a.title}</div>
                  <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-2">
                    <span>{a.courseName}</span>
                    <span>·</span>
                    <span className="capitalize">{a.type}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5 line-clamp-1">{a.description}</div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <div className={`text-xs px-2.5 py-1 rounded-full border font-medium capitalize inline-block ${statusColors[a.status]}`}>
                    {a.grade !== undefined ? `${a.grade}/${a.maxGrade}` : a.status}
                  </div>
                  <div className={`text-xs block ${
                    daysLeft < 0 ? 'text-red-500' : daysLeft <= 2 ? 'text-orange-500' : 'text-gray-400'
                  }`}>
                    {daysLeft < 0
                      ? `${Math.abs(daysLeft)}d overdue`
                      : daysLeft === 0
                      ? 'Due today'
                      : `Due ${formattedDate}`}
                  </div>
                </div>
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="px-5 py-12 text-center text-gray-400 text-sm">
              No assignments found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
