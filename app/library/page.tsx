'use client';

import { useState } from 'react';
import {
  BookOpen, Search, Filter, ExternalLink, Download,
  BookMarked, FileText, Video, Database, Presentation,
  Newspaper, GraduationCap, Star,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const RESOURCE_TYPE_ICONS: Record<string, React.ElementType> = {
  EBOOK: BookOpen, JOURNAL: BookMarked, RESEARCH_PAPER: FileText,
  TEXTBOOK: GraduationCap, ARTICLE: Newspaper, VIDEO_LECTURE: Video,
  DATASET: Database, PRESENTATION: Presentation, WORKSHEET: FileText, OTHER: FileText,
};

const RESOURCE_TYPE_COLORS: Record<string, string> = {
  EBOOK: '#3b82f6', JOURNAL: '#8b5cf6', RESEARCH_PAPER: '#0891b2',
  TEXTBOOK: '#059669', ARTICLE: '#d97706', VIDEO_LECTURE: '#ef4444',
  DATASET: '#6b7280', PRESENTATION: '#ec4899', WORKSHEET: '#f59e0b', OTHER: '#6b7280',
};

const MOCK_RESOURCES = [
  { id: '1', title: 'The Elements of Style', type: 'EBOOK', subject: 'English', authors: ['William Strunk Jr.', 'E.B. White'], publishedYear: 1959, tags: ['writing', 'grammar', 'style'], description: 'The quintessential guide to clear and concise writing for students and professionals.', url: '#', viewCount: 342, downloadCount: 187 },
  { id: '2', title: 'American Historical Review', type: 'JOURNAL', subject: 'History', authors: ['American Historical Association'], publishedYear: 2024, tags: ['history', 'academic', 'peer-reviewed'], description: 'Leading journal covering all periods and geographical areas of historical research.', url: '#', viewCount: 128, downloadCount: 54 },
  { id: '3', title: 'AP Chemistry: The Central Science', type: 'TEXTBOOK', subject: 'Chemistry', authors: ['Theodore Brown', 'H. Eugene LeMay'], publishedYear: 2022, tags: ['chemistry', 'ap', 'textbook'], description: 'Comprehensive AP Chemistry textbook covering all College Board exam topics.', url: '#', viewCount: 891, downloadCount: 445 },
  { id: '4', title: 'Calculus: Early Transcendentals', type: 'TEXTBOOK', subject: 'Mathematics', authors: ['James Stewart'], publishedYear: 2020, tags: ['calculus', 'math', 'ap'], description: 'The most widely used calculus textbook, covering differential and integral calculus.', url: '#', viewCount: 1243, downloadCount: 621 },
  { id: '5', title: 'Climate Change and Biodiversity', type: 'RESEARCH_PAPER', subject: 'Science', authors: ['Dr. Jane Moore', 'Dr. Robert Chen'], publishedYear: 2023, tags: ['climate', 'biology', 'environment'], description: 'Peer-reviewed study on the effects of climate change on global biodiversity patterns.', url: '#', viewCount: 89, downloadCount: 32 },
  { id: '6', title: 'Introduction to Machine Learning (Video Series)', type: 'VIDEO_LECTURE', subject: 'Computer Science', authors: ['Prof. Andrew Ng'], publishedYear: 2023, tags: ['AI', 'machine-learning', 'CS'], description: 'Foundational video lecture series on machine learning concepts for advanced students.', url: '#', viewCount: 567, downloadCount: 0 },
  { id: '7', title: 'The Norton Anthology of American Literature', type: 'EBOOK', subject: 'English', authors: ['Robert Levine'], publishedYear: 2022, tags: ['literature', 'american', 'anthology'], description: 'Comprehensive anthology spanning colonial times to the present.', url: '#', viewCount: 234, downloadCount: 98 },
  { id: '8', title: 'World History: Patterns of Interaction', type: 'TEXTBOOK', subject: 'Social Studies', authors: ['Roger Beck', 'Linda Black'], publishedYear: 2021, tags: ['world-history', 'social-studies'], description: 'Standards-aligned world history textbook for high school students.', url: '#', viewCount: 445, downloadCount: 221 },
];

const SUBJECTS = [...new Set(MOCK_RESOURCES.map(r => r.subject))].sort();
const TYPES = [...new Set(MOCK_RESOURCES.map(r => r.type))];

export default function LibraryPage() {
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [savedResources, setSavedResources] = useState<Set<string>>(new Set());

  const filtered = MOCK_RESOURCES.filter(r => {
    const matchesSearch = !search ||
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.authors.some(a => a.toLowerCase().includes(search.toLowerCase())) ||
      r.tags.some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchesSubject = !subjectFilter || r.subject === subjectFilter;
    const matchesType = !typeFilter || r.type === typeFilter;
    return matchesSearch && matchesSubject && matchesType;
  });

  const toggleSave = (id: string) => {
    setSavedResources(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      <section aria-labelledby="library-heading">
        <h1 id="library-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <BookOpen className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          Digital Library
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
          {MOCK_RESOURCES.length} resources · eBooks, journals, textbooks, and research papers
        </p>
      </section>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by title, author, or tag..."
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
            aria-label="Search library"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
          <select value={subjectFilter} onChange={e => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
            aria-label="Filter by subject">
            <option value="">All Subjects</option>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
            className="px-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
            aria-label="Filter by type">
            <option value="">All Types</option>
            {TYPES.map(t => <option key={t}>{t.replace(/_/g, ' ')}</option>)}
          </select>
        </div>
        <span className="text-sm ml-auto" style={{ color: 'var(--t-text-muted)' }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Resource grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4" role="list" aria-label="Library resources">
        {filtered.map(resource => {
          const Icon = RESOURCE_TYPE_ICONS[resource.type] ?? FileText;
          const color = RESOURCE_TYPE_COLORS[resource.type] ?? '#6b7280';
          const isSaved = savedResources.has(resource.id);

          return (
            <div
              key={resource.id}
              className="rounded-xl flex flex-col overflow-hidden transition-all"
              style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}
              role="listitem"
            >
              {/* Header */}
              <div className="p-4 flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${color}20` }}>
                  <Icon className="w-5 h-5" style={{ color }} aria-hidden="true" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold leading-tight" style={{ color: 'var(--t-text)' }}>{resource.title}</h3>
                    <button
                      onClick={() => toggleSave(resource.id)}
                      aria-label={isSaved ? 'Remove from saved' : 'Save resource'}
                      className="shrink-0 p-1 rounded"
                    >
                      <Star className="w-4 h-4" style={{ color: isSaved ? '#f59e0b' : 'var(--t-text-muted)', fill: isSaved ? '#f59e0b' : 'none' }} />
                    </button>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                    {resource.authors.slice(0, 2).join(', ')}{resource.authors.length > 2 ? ' et al.' : ''} · {resource.publishedYear}
                  </p>
                </div>
              </div>

              <div className="px-4 pb-3 flex-1">
                <p className="text-xs leading-relaxed line-clamp-2" style={{ color: 'var(--t-text-secondary)' }}>{resource.description}</p>
                <div className="flex gap-1 mt-2 flex-wrap">
                  <Badge variant="default">{resource.subject}</Badge>
                  {resource.tags.slice(0, 2).map(tag => (
                    <span key={tag} className="text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-muted)' }}>#{tag}</span>
                  ))}
                </div>
              </div>

              <div className="px-4 pb-4 pt-2 border-t flex items-center justify-between" style={{ borderColor: 'var(--t-border)' }}>
                <div className="flex gap-3 text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  <span className="flex items-center gap-1"><BookOpen className="w-3 h-3" />{resource.viewCount}</span>
                  {resource.downloadCount > 0 && (
                    <span className="flex items-center gap-1"><Download className="w-3 h-3" />{resource.downloadCount}</span>
                  )}
                </div>
                <a
                  href={resource.url}
                  className="flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg text-white"
                  style={{ background: 'var(--accent)' }}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${resource.title}`}
                >
                  <ExternalLink className="w-3 h-3" />
                  Access
                </a>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-sm" style={{ color: 'var(--t-text-muted)' }}>
          No resources match your search. Try different keywords or filters.
        </div>
      )}
    </div>
  );
}
