'use client';

import { useState } from 'react';
import {
  MessageSquare, Pin, Lock, ThumbsUp, Eye, Plus,
  ChevronRight, Search, Tag, X, Send, Reply,
} from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

// Mock data
const MOCK_THREADS = [
  {
    id: 't1', courseTitle: 'AP English Literature', title: 'Discussion: Symbolism in The Great Gatsby',
    body: 'What symbols in Gatsby do you find most compelling? I\'ve been thinking about the green light and what it represents beyond just Daisy...',
    authorName: 'Ms. Johnson', tags: ['symbolism', 'gatsby', 'discussion'],
    isPinned: true, isLocked: false, viewCount: 47, upvoteCount: 12, replyCount: 18,
    lastActivityAt: new Date(Date.now() - 1800000).toISOString(),
  },
  {
    id: 't2', courseTitle: 'US History', title: 'How did the New Deal reshape American society?',
    body: 'Let\'s explore the long-term effects of FDR\'s New Deal programs on American social and economic policy...',
    authorName: 'Mr. Chen', tags: ['new-deal', 'fdr', 'economics'],
    isPinned: false, isLocked: false, viewCount: 31, upvoteCount: 8, replyCount: 11,
    lastActivityAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    id: 't3', courseTitle: 'AP English Literature', title: 'Study Group: Midterm Essay Tips',
    body: 'Sharing notes and strategies for the upcoming midterm essay. Drop your tips below!',
    authorName: 'Alex Johnson', tags: ['study-tips', 'midterm'],
    isPinned: false, isLocked: false, viewCount: 89, upvoteCount: 24, replyCount: 32,
    lastActivityAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    id: 't4', courseTitle: 'Chemistry', title: 'Lab Report Help: Titration Experiment',
    body: 'Can someone explain the endpoint color change we were supposed to observe? I\'m confused about the phenolphthalein results.',
    authorName: 'Riley B.', tags: ['lab', 'chemistry', 'help'],
    isPinned: false, isLocked: true, viewCount: 22, upvoteCount: 5, replyCount: 7,
    lastActivityAt: new Date(Date.now() - 86400000).toISOString(),
  },
];

const MOCK_REPLIES: Record<string, Array<{
  id: string; authorName: string; body: string; upvoteCount: number;
  isTeacherAnswer: boolean; createdAt: string;
  children: Array<{ id: string; authorName: string; body: string; createdAt: string }>;
}>> = {
  t1: [
    {
      id: 'r1', authorName: 'Ms. Johnson', body: 'Great question! The green light is one of the most analyzed symbols. Think about its physical location — across the water, always in sight but never quite reachable. How does this relate to the novel\'s critique of the American Dream?',
      upvoteCount: 14, isTeacherAnswer: true, createdAt: new Date(Date.now() - 1600000).toISOString(),
      children: [
        { id: 'r1c1', authorName: 'Alex J.', body: 'I think it shows that the American Dream is inherently unattainable — just like Gatsby can never truly have Daisy.', createdAt: new Date(Date.now() - 1500000).toISOString() },
        { id: 'r1c2', authorName: 'Riley B.', body: 'But doesn\'t the light also represent hope? It keeps Gatsby motivated even if it\'s unreachable.', createdAt: new Date(Date.now() - 1400000).toISOString() },
      ],
    },
    {
      id: 'r2', authorName: 'Jordan M.', body: 'The eyes of Doctor T.J. Eckleburg are my favorite symbol — they represent God watching over a godless world.',
      upvoteCount: 6, isTeacherAnswer: false, createdAt: new Date(Date.now() - 900000).toISOString(),
      children: [],
    },
  ],
};

function ThreadCard({ thread, onClick }: { thread: typeof MOCK_THREADS[0]; onClick: () => void }) {
  const timeAgo = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
    return `${Math.floor(diff / 86400000)}d ago`;
  };

  return (
    <button
      className="w-full text-left rounded-xl p-4 flex items-start gap-3 transition-colors"
      style={{ background: 'var(--t-surface)', border: `1px solid ${thread.isPinned ? 'var(--accent)' : 'var(--t-border)'}` }}
      onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
      onMouseLeave={e => (e.currentTarget.style.background = 'var(--t-surface)')}
      onClick={onClick}
    >
      <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5" style={{ background: 'var(--accent-light)' }}>
        <MessageSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          {thread.isPinned && <Pin className="w-3 h-3" style={{ color: 'var(--accent)' }} aria-label="Pinned" />}
          {thread.isLocked && <Lock className="w-3 h-3" style={{ color: 'var(--t-text-muted)' }} aria-label="Locked" />}
          <span className="text-sm font-semibold truncate" style={{ color: 'var(--t-text)' }}>{thread.title}</span>
        </div>
        <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--t-text-secondary)' }}>
          {thread.courseTitle} · {thread.authorName}
        </div>
        <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--t-text-muted)' }}>{thread.body}</p>
        <div className="flex items-center gap-4 mt-2 text-xs" style={{ color: 'var(--t-text-muted)' }}>
          <span className="flex items-center gap-1"><Reply className="w-3 h-3" aria-hidden="true" />{thread.replyCount}</span>
          <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" aria-hidden="true" />{thread.upvoteCount}</span>
          <span className="flex items-center gap-1"><Eye className="w-3 h-3" aria-hidden="true" />{thread.viewCount}</span>
          <span className="ml-auto">{timeAgo(thread.lastActivityAt)}</span>
        </div>
        <div className="flex gap-1 mt-2 flex-wrap">
          {thread.tags.slice(0, 3).map(tag => (
            <span key={tag} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-secondary)' }}>
              #{tag}
            </span>
          ))}
        </div>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0 mt-1" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
    </button>
  );
}

function ThreadView({ thread, onBack }: { thread: typeof MOCK_THREADS[0]; onBack: () => void }) {
  const [replyText, setReplyText] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const replies = MOCK_REPLIES[thread.id] ?? [];
  const [likedReplies, setLikedReplies] = useState<Set<string>>(new Set());

  return (
    <div className="space-y-4">
      <button
        onClick={onBack}
        className="text-sm flex items-center gap-1 hover:underline"
        style={{ color: 'var(--accent)' }}
      >
        ← Back to discussions
      </button>

      <div className="rounded-xl p-5 space-y-3" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
        <div className="flex items-start gap-2 flex-wrap">
          {thread.isPinned && <Badge variant="default"><Pin className="w-3 h-3 mr-1 inline" />Pinned</Badge>}
          {thread.isLocked && <Badge variant="warning"><Lock className="w-3 h-3 mr-1 inline" />Locked</Badge>}
          <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{thread.courseTitle}</span>
        </div>
        <h1 className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{thread.title}</h1>
        <div className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
          Posted by <strong>{thread.authorName}</strong>
        </div>
        <p className="text-sm leading-relaxed" style={{ color: 'var(--t-text)' }}>{thread.body}</p>
        <div className="flex gap-1 flex-wrap">
          {thread.tags.map(tag => (
            <span key={tag} className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-secondary)' }}>
              #{tag}
            </span>
          ))}
        </div>
        <div className="flex gap-4 text-xs pt-1" style={{ color: 'var(--t-text-muted)' }}>
          <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3" />{thread.upvoteCount} likes</span>
          <span className="flex items-center gap-1"><Reply className="w-3 h-3" />{thread.replyCount} replies</span>
          <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{thread.viewCount} views</span>
        </div>
      </div>

      {/* Replies */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text-secondary)' }}>
          {replies.length} {replies.length === 1 ? 'Reply' : 'Replies'}
        </h2>
        {replies.map(reply => (
          <div key={reply.id} className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
            <div className="p-4 space-y-2" style={{ background: reply.isTeacherAnswer ? 'var(--accent-light)' : 'var(--t-surface)' }}>
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-secondary)' }}>
                  {reply.authorName.charAt(0)}
                </div>
                <span className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{reply.authorName}</span>
                {reply.isTeacherAnswer && <Badge variant="primary">Teacher</Badge>}
              </div>
              <p className="text-sm" style={{ color: 'var(--t-text)' }}>{reply.body}</p>
              <button
                className="flex items-center gap-1 text-xs"
                style={{ color: likedReplies.has(reply.id) ? 'var(--accent)' : 'var(--t-text-muted)' }}
                onClick={() => setLikedReplies(prev => { const next = new Set(prev); next.has(reply.id) ? next.delete(reply.id) : next.add(reply.id); return next; })}
                aria-label={`Like reply by ${reply.authorName}`}
              >
                <ThumbsUp className="w-3 h-3" />
                {reply.upvoteCount + (likedReplies.has(reply.id) ? 1 : 0)}
              </button>
            </div>
            {reply.children.length > 0 && (
              <div className="ml-6 border-l-2 pl-4 py-3 space-y-3" style={{ borderColor: 'var(--t-border)', background: 'var(--t-surface-alt)' }}>
                {reply.children.map(child => (
                  <div key={child.id} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold" style={{ background: 'var(--t-badge-bg)', color: 'var(--t-text-secondary)' }}>
                        {child.authorName.charAt(0)}
                      </div>
                      <span className="text-xs font-semibold" style={{ color: 'var(--t-text)' }}>{child.authorName}</span>
                    </div>
                    <p className="text-sm pl-8" style={{ color: 'var(--t-text)' }}>{child.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Reply composer */}
      {!thread.isLocked && (
        <div className="rounded-xl p-4 space-y-3" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
          <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Add a Reply</h3>
          {submitted ? (
            <div className="flex items-center gap-2 text-sm py-2" style={{ color: 'var(--sem-success-text)' }}>
              <Send className="w-4 h-4" />
              Reply posted successfully!
            </div>
          ) : (
            <>
              <textarea
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                placeholder="Share your thoughts..."
                rows={4}
                className="w-full text-sm px-3 py-2 rounded-lg resize-none focus:outline-none"
                style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
              />
              <div className="flex justify-end">
                <button
                  onClick={() => { if (replyText.trim()) { setSubmitted(true); setReplyText(''); } }}
                  disabled={!replyText.trim()}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white disabled:opacity-40 transition-opacity"
                  style={{ background: 'var(--accent)' }}
                >
                  <Send className="w-3.5 h-3.5" />
                  Post Reply
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default function DiscussionsPage() {
  const [selectedThread, setSelectedThread] = useState<typeof MOCK_THREADS[0] | null>(null);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [showNewThread, setShowNewThread] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [newTags, setNewTags] = useState('');

  const courses = [...new Set(MOCK_THREADS.map(t => t.courseTitle))];
  const filtered = MOCK_THREADS.filter(t => {
    const matchesSearch = !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.authorName.toLowerCase().includes(search.toLowerCase());
    const matchesCourse = !courseFilter || t.courseTitle === courseFilter;
    return matchesSearch && matchesCourse;
  });

  if (selectedThread) {
    return (
      <div className="p-4 md:p-6 max-w-3xl mx-auto">
        <ThreadView thread={selectedThread} onBack={() => setSelectedThread(null)} />
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <section aria-labelledby="discussions-heading">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 id="discussions-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <MessageSquare className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              Discussion Boards
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
              Course discussions, study groups, and Q&A threads
            </p>
          </div>
          <button
            onClick={() => setShowNewThread(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white font-medium"
            style={{ background: 'var(--accent)' }}
          >
            {showNewThread ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showNewThread ? 'Cancel' : 'New Thread'}
          </button>
        </div>
      </section>

      {/* New thread form */}
      {showNewThread && (
        <div className="rounded-xl p-5 space-y-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--accent)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Create New Thread</h2>
          <input
            value={newTitle}
            onChange={e => setNewTitle(e.target.value)}
            placeholder="Thread title..."
            className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
          />
          <textarea
            value={newBody}
            onChange={e => setNewBody(e.target.value)}
            placeholder="What would you like to discuss?"
            rows={4}
            className="w-full px-3 py-2 rounded-lg text-sm resize-none focus:outline-none"
            style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
          />
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
            <input
              value={newTags}
              onChange={e => setNewTags(e.target.value)}
              placeholder="Tags (comma-separated)..."
              className="flex-1 px-3 py-2 rounded-lg text-sm focus:outline-none"
              style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowNewThread(false)} className="px-4 py-2 rounded-lg text-sm" style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>Cancel</button>
            <button
              onClick={() => { if (newTitle && newBody) setShowNewThread(false); }}
              disabled={!newTitle || !newBody}
              className="px-4 py-2 rounded-lg text-sm text-white disabled:opacity-40"
              style={{ background: 'var(--accent)' }}
            >
              Post Thread
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--t-text-muted)' }} aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search discussions..."
            className="w-full pl-9 pr-3 py-2 rounded-lg text-sm focus:outline-none"
            style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
            aria-label="Search discussions"
          />
        </div>
        <select
          value={courseFilter}
          onChange={e => setCourseFilter(e.target.value)}
          className="px-3 py-2 rounded-lg text-sm focus:outline-none"
          style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
          aria-label="Filter by course"
        >
          <option value="">All Courses</option>
          {courses.map(c => <option key={c}>{c}</option>)}
        </select>
      </div>

      {/* Thread list */}
      <div className="space-y-3" role="list" aria-label="Discussion threads">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-sm" style={{ color: 'var(--t-text-muted)' }}>No threads match your search.</div>
        ) : (
          filtered.map(t => (
            <div key={t.id} role="listitem">
              <ThreadCard thread={t} onClick={() => setSelectedThread(t)} />
            </div>
          ))
        )}
      </div>
    </div>
  );
}
