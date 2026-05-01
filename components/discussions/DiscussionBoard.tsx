'use client';

/**
 * DiscussionBoard — full-featured discussion component for a course.
 *
 * Teacher view: create prompts, see all posts (incl. flagged low-quality),
 *   view participation analytics, pin exemplars, quick-grade inline.
 *
 * Student view: see published prompts, post responses, reply to peers,
 *   see high-quality exemplars for guidance, track own word count live.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import {
  MessageSquare, Plus, ChevronDown, ChevronUp, Users, BookOpen,
  Send, Loader2, X, BarChart2, Clock, AlertCircle, Pin,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { DiscussionThread, type Post } from './DiscussionThread';

// ─── Types ────────────────────────────────────────────────────────────────────

interface RubricCriterion { name: string; points: number; description: string; }

interface PromptStats {
  postCount: number; replyCount: number; studentCount: number; avgWordCount: number;
}

interface Prompt {
  id: string;
  title: string;
  body: string;
  type: string;
  minWords: number;
  peerRepliesRequired: number;
  dueAt: string | null;
  pointsPossible: number;
  rubric: RubricCriterion[];
  isPublished: boolean;
  isPinned: boolean;
  stats?: PromptStats;
  myPostId: string | null;
  replyCount: number;
}

interface DiscussionBoardProps {
  courseId: string;
  isTeacher: boolean;
  currentUserId: string;
  currentUserName: string;
}

const TYPE_COLORS: Record<string, string> = {
  discussion: 'info',
  reflection: 'default',
  debate:     'warning',
  q_and_a:   'success',
};

const TYPE_LABELS: Record<string, string> = {
  discussion: 'Discussion',
  reflection: 'Reflection',
  debate:     'Debate',
  q_and_a:   'Q&A',
};

function wordCount(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1)   return 'just now';
  if (m < 60)  return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24)  return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30)  return `${d}d ago`;
  return new Date(iso).toLocaleDateString();
}

// ─── Create Prompt Modal (teacher only) ──────────────────────────────────────

function CreatePromptModal({
  courseId, onCreated, onClose,
}: { courseId: string; onCreated: (p: Prompt) => void; onClose: () => void }) {
  const [title,     setTitle]     = useState('');
  const [body,      setBody]      = useState('');
  const [type,      setType]      = useState('discussion');
  const [minWords,  setMinWords]  = useState(150);
  const [replies,   setReplies]   = useState(2);
  const [points,    setPoints]    = useState(10);
  const [dueAt,     setDueAt]     = useState('');
  const [publish,   setPublish]   = useState(false);
  const [saving,    setSaving]    = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') onClose(); }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit() {
    if (!title.trim() || !body.trim()) { setError('Title and prompt body are required.'); return; }
    setSaving(true); setError(null);
    try {
      const res = await fetch(`/api/courses/${courseId}/discussions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title, body, type,
          minWords, peerRepliesRequired: replies, pointsPossible: points,
          dueAt: dueAt || null, isPublished: publish,
        }),
      });
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (!json?.data) { setError('Failed to create prompt. Please try again.'); return; }
      onCreated({ ...json.data, stats: undefined, myPostId: null, replyCount: 0 });
      onClose();
    } catch {
      setError('Network error.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.5)' }}>
      <div className="w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
        <div className="flex items-center justify-between px-5 py-4" style={{ borderBottom: '1px solid var(--t-border)' }}>
          <h2 className="font-bold text-base" style={{ color: 'var(--t-text)' }}>New Discussion Prompt</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: 'var(--t-text-muted)' }}><X className="w-4 h-4" /></button>
        </div>
        <div className="p-5 space-y-4 overflow-y-auto max-h-[75vh]">
          {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Rhetorical Analysis: Does Ethos Trump Logos?" className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Prompt Body *</label>
            <textarea value={body} onChange={e => setBody(e.target.value)} placeholder="Write your discussion prompt here. Be specific about what students should address." rows={6} className="w-full px-3 py-2 rounded-lg text-sm resize-y" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Type</label>
              <select value={type} onChange={e => setType(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
                <option value="discussion">Discussion</option>
                <option value="reflection">Reflection</option>
                <option value="debate">Debate</option>
                <option value="q_and_a">Q&A</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Points</label>
              <input type="number" value={points} onChange={e => setPoints(Number(e.target.value))} min={0} max={200} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Min Words</label>
              <input type="number" value={minWords} onChange={e => setMinWords(Number(e.target.value))} min={0} max={2000} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Peer Replies Required</label>
              <input type="number" value={replies} onChange={e => setReplies(Number(e.target.value))} min={0} max={10} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1" style={{ color: 'var(--t-text-secondary)' }}>Due Date (optional)</label>
            <input type="datetime-local" value={dueAt} onChange={e => setDueAt(e.target.value)} className="w-full px-3 py-2 rounded-lg text-sm" style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
          </div>

          <label className="flex items-center gap-2 text-sm cursor-pointer select-none" style={{ color: 'var(--t-text-secondary)' }}>
            <input type="checkbox" checked={publish} onChange={e => setPublish(e.target.checked)} className="rounded" />
            Publish immediately (students can see and post)
          </label>
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-4" style={{ borderTop: '1px solid var(--t-border)' }}>
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>Cancel</button>
          <button onClick={() => void submit()} disabled={saving} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50" style={{ background: 'var(--accent)' }}>
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            {saving ? 'Creating…' : publish ? 'Create & Publish' : 'Create Draft'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Post Composer ────────────────────────────────────────────────────────────

function PostComposer({
  prompt, authorName, onPosted,
}: { prompt: Prompt; authorName: string; onPosted: (post: Post) => void }) {
  const [body,      setBody]      = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error,     setError]     = useState<string | null>(null);

  const wc      = wordCount(body);
  const metMin  = wc >= prompt.minWords;

  async function submit() {
    if (!body.trim()) return;
    setSubmitting(true); setError(null);
    try {
      const res = await fetch(`/api/discussions/${prompt.id}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      });
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (!json?.data) { setError('Failed to submit. Please try again.'); return; }
      onPosted({ ...json.data, replies: [] });
      setBody('');
    } catch {
      setError('Network error.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--accent)', background: 'color-mix(in srgb, var(--t-accent-light) 60%, var(--t-surface))' }}>
      <div className="px-4 pt-3.5 pb-2 flex items-center gap-2" style={{ borderBottom: '1px solid var(--t-border)' }}>
        <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0" style={{ background: 'var(--t-text-secondary)' }}>
          {authorName.charAt(0)}
        </div>
        <span className="text-xs font-semibold" style={{ color: 'var(--t-text)' }}>{authorName}</span>
        <span className="text-[10px] ml-auto" style={{ color: metMin ? 'var(--sem-success-text)' : 'var(--t-text-muted)' }}>
          {wc}/{prompt.minWords} words {metMin ? '✓' : ''}
        </span>
      </div>
      {error && (
        <div className="px-4 pt-2">
          <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>
        </div>
      )}
      <textarea
        value={body}
        onChange={e => setBody(e.target.value)}
        placeholder={`Write your response here (minimum ${prompt.minWords} words)…`}
        rows={6}
        className="w-full px-4 pt-3 pb-2 text-sm leading-relaxed resize-none outline-none"
        style={{ background: 'transparent', color: 'var(--t-text)' }}
      />
      <div className="px-4 pb-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-[10px]" style={{ color: 'var(--t-text-muted)' }}>
          <span className="flex items-center gap-1"><Users className="w-3 h-3" /> Reply to {prompt.peerRepliesRequired} peers after posting</span>
        </div>
        <button
          onClick={() => void submit()}
          disabled={!metMin || submitting}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-50 transition-opacity"
          style={{ background: 'var(--accent)' }}
          title={!metMin ? `Need ${prompt.minWords - wc} more words` : ''}
        >
          {submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
          {submitting ? 'Submitting…' : 'Post Response'}
        </button>
      </div>
    </div>
  );
}

// ─── Single Prompt Accordion ──────────────────────────────────────────────────

function PromptAccordion({
  prompt, courseId, isTeacher, currentUserId, currentUserName,
}: {
  prompt: Prompt; courseId: string; isTeacher: boolean;
  currentUserId: string; currentUserName: string;
}) {
  const [open,      setOpen]      = useState(prompt.isPinned);
  const [posts,     setPosts]     = useState<Post[] | null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const [showRubric, setShowRubric] = useState(false);

  const myPost = posts?.find(p => p.authorId === currentUserId);

  async function loadPosts() {
    if (posts !== null) return;
    setLoading(true); setError(null);
    try {
      const res  = await fetch(`/api/discussions/${prompt.id}`);
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (json?.data?.posts) {
        setPosts(json.data.posts);
      } else {
        setError('Failed to load posts.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }

  function toggleOpen() {
    const next = !open;
    setOpen(next);
    if (next && posts === null) void loadPosts();
  }

  function handlePosted(post: Post) {
    setPosts(prev => prev ? [...prev, post] : [post]);
  }

  async function handleReplySubmit(postId: string, body: string) {
    const res  = await fetch(`/api/discussions/${postId}/replies`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body }),
    });
    const json = res.ok ? await res.json().catch(() => null) : null;
    if (json?.data) {
      setPosts(prev => prev?.map(p =>
        p.id === postId ? { ...p, replies: [...p.replies, json.data] } : p
      ) ?? null);
    }
  }

  const overdue = prompt.dueAt && new Date(prompt.dueAt) < new Date();

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
      {/* Accordion header */}
      <button
        onClick={toggleOpen}
        className="w-full flex items-start gap-3 px-4 py-4 text-left transition-colors"
        style={{ background: open ? 'var(--t-surface)' : 'var(--t-surface-alt)' }}
        aria-expanded={open}
      >
        <div className="shrink-0 mt-0.5">
          {open
            ? <ChevronUp className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            : <ChevronDown className="w-4 h-4" style={{ color: 'var(--t-text-muted)' }} />}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            {prompt.isPinned && <Pin className="w-3 h-3 shrink-0" style={{ color: 'var(--accent)' }} />}
            <span className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{prompt.title}</span>
            <Badge variant={TYPE_COLORS[prompt.type] as 'info' | 'default' | 'warning' | 'success' | 'danger'}>{TYPE_LABELS[prompt.type]}</Badge>
            {!prompt.isPublished && isTeacher && <Badge variant="warning">draft</Badge>}
            {prompt.myPostId && <Badge variant="success">posted</Badge>}
          </div>
          <div className="flex items-center gap-3 flex-wrap text-[10px]" style={{ color: 'var(--t-text-muted)' }}>
            <span>{prompt.pointsPossible} pts · {prompt.minWords}+ words · {prompt.peerRepliesRequired} peer {prompt.peerRepliesRequired === 1 ? 'reply' : 'replies'}</span>
            {prompt.dueAt && (
              <span className="flex items-center gap-1" style={{ color: overdue ? 'var(--sem-danger-text)' : undefined }}>
                <Clock className="w-2.5 h-2.5" />
                {overdue ? 'Overdue: ' : 'Due: '}{new Date(prompt.dueAt).toLocaleDateString()}
              </span>
            )}
            {prompt.stats && (
              <span className="flex items-center gap-1">
                <Users className="w-2.5 h-2.5" /> {prompt.stats.studentCount} students · {prompt.stats.postCount} posts · avg {prompt.stats.avgWordCount}w
              </span>
            )}
          </div>
        </div>
      </button>

      {open && (
        <div className="border-t space-y-4" style={{ borderColor: 'var(--t-border)' }}>
          {/* Prompt body */}
          <div className="px-5 pt-4">
            <div className="rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap" style={{ background: 'var(--t-surface-alt)', color: 'var(--t-text-secondary)', border: '1px solid var(--t-border)' }}>
              {prompt.body}
            </div>
          </div>

          {/* Rubric toggle */}
          {prompt.rubric.length > 0 && (
            <div className="px-5">
              <button
                onClick={() => setShowRubric(r => !r)}
                className="flex items-center gap-1.5 text-xs font-medium"
                style={{ color: 'var(--accent)' }}
              >
                <BookOpen className="w-3.5 h-3.5" />
                {showRubric ? 'Hide' : 'View'} Grading Rubric ({prompt.pointsPossible} pts total)
              </button>
              {showRubric && (
                <div className="mt-2 rounded-lg overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
                  <table className="w-full text-xs">
                    <thead>
                      <tr style={{ background: 'var(--t-surface-alt)', borderBottom: '1px solid var(--t-border)' }}>
                        <th className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Criterion</th>
                        <th className="px-3 py-2 text-center font-semibold w-16" style={{ color: 'var(--t-text-secondary)' }}>Points</th>
                        <th className="px-3 py-2 text-left font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prompt.rubric.map((c, i) => (
                        <tr key={c.name} style={{ borderBottom: i < prompt.rubric.length - 1 ? '1px solid var(--t-border)' : undefined }}>
                          <td className="px-3 py-2 font-medium" style={{ color: 'var(--t-text)' }}>{c.name}</td>
                          <td className="px-3 py-2 text-center font-bold" style={{ color: 'var(--accent)' }}>{c.points}</td>
                          <td className="px-3 py-2" style={{ color: 'var(--t-text-secondary)' }}>{c.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="px-5">
              <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>
            </div>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} />
            </div>
          )}

          {/* Posts */}
          {posts !== null && (
            <div className="px-5 pb-5 space-y-3">
              {/* Participation summary for teacher */}
              {isTeacher && prompt.stats && (
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Students',   value: prompt.stats.studentCount },
                    { label: 'Posts',      value: prompt.stats.postCount },
                    { label: 'Replies',    value: prompt.stats.replyCount },
                    { label: 'Avg Words',  value: prompt.stats.avgWordCount },
                  ].map(s => (
                    <div key={s.label} className="rounded-lg px-3 py-2 text-center" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}>
                      <p className="text-base font-bold" style={{ color: 'var(--t-text)' }}>{s.value}</p>
                      <p className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{s.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Composer — only if student has not yet posted */}
              {!myPost && !isTeacher && (
                <PostComposer
                  prompt={prompt}
                  authorName={currentUserName}
                  onPosted={handlePosted}
                />
              )}

              {/* Posts list */}
              {posts.length === 0 ? (
                <div className="text-center py-10 rounded-xl" style={{ border: '2px dashed var(--t-border)', color: 'var(--t-text-muted)' }}>
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No responses yet. Be the first to post!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* High-quality exemplars first */}
                  {posts.filter(p => p.isExampleHigh).map(post => (
                    <DiscussionThread
                      key={post.id} post={post}
                      minWords={prompt.minWords} pointsPossible={prompt.pointsPossible}
                      isTeacher={isTeacher} currentUserId={currentUserId}
                      onReplySubmit={handleReplySubmit}
                    />
                  ))}
                  {/* Regular posts */}
                  {posts.filter(p => !p.isExampleHigh).map(post => (
                    <DiscussionThread
                      key={post.id} post={post}
                      minWords={prompt.minWords} pointsPossible={prompt.pointsPossible}
                      isTeacher={isTeacher} currentUserId={currentUserId}
                      onReplySubmit={handleReplySubmit}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Board ───────────────────────────────────────────────────────────────

export function DiscussionBoard({ courseId, isTeacher, currentUserId, currentUserName }: DiscussionBoardProps) {
  const [prompts,    setPrompts]   = useState<Prompt[]>([]);
  const [loading,    setLoading]   = useState(true);
  const [error,      setError]     = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const loadPrompts = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const res  = await fetch(`/api/courses/${courseId}/discussions`);
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (json?.data) setPrompts(json.data);
      else setError('Failed to load discussions.');
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => { void loadPrompts(); }, [loadPrompts]);

  const published = prompts.filter(p => p.isPublished);
  const drafts    = prompts.filter(p => !p.isPublished);
  const myPosted  = prompts.filter(p => p.myPostId).length;

  return (
    <div className="space-y-4">
      {/* Board header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <MessageSquare className="w-4 h-4" style={{ color: 'var(--accent)' }} />
            Discussion Board
          </h2>
          {!isTeacher && prompts.length > 0 && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
              {myPosted}/{published.length} prompts responded to
            </p>
          )}
          {isTeacher && (
            <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
              {published.length} published · {drafts.length} drafts
            </p>
          )}
        </div>
        {isTeacher && (
          <button
            onClick={() => setShowCreate(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-white"
            style={{ background: 'var(--accent)' }}
          >
            <Plus className="w-3.5 h-3.5" /> New Prompt
          </button>
        )}
      </div>

      {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-5 h-5 animate-spin" style={{ color: 'var(--accent)' }} />
        </div>
      ) : prompts.length === 0 ? (
        <div className="text-center py-16 rounded-2xl" style={{ border: '2px dashed var(--t-border)' }}>
          <MessageSquare className="w-10 h-10 mx-auto mb-3 opacity-30" style={{ color: 'var(--t-text-muted)' }} />
          <p className="font-semibold mb-1" style={{ color: 'var(--t-text)' }}>No discussions yet</p>
          {isTeacher
            ? <p className="text-sm" style={{ color: 'var(--t-text-muted)' }}>Create your first discussion prompt to engage students.</p>
            : <p className="text-sm" style={{ color: 'var(--t-text-muted)' }}>Your teacher hasn&apos;t posted any discussion prompts yet.</p>}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Pinned first */}
          {prompts.filter(p => p.isPinned).map(p => (
            <PromptAccordion key={p.id} prompt={p} courseId={courseId} isTeacher={isTeacher} currentUserId={currentUserId} currentUserName={currentUserName} />
          ))}
          {/* Teacher draft prompts */}
          {isTeacher && drafts.filter(p => !p.isPinned).length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--t-text-muted)' }}>Drafts</p>
              {drafts.filter(p => !p.isPinned).map(p => (
                <PromptAccordion key={p.id} prompt={p} courseId={courseId} isTeacher={isTeacher} currentUserId={currentUserId} currentUserName={currentUserName} />
              ))}
            </div>
          )}
          {/* Published */}
          {published.filter(p => !p.isPinned).length > 0 && (
            <div className="space-y-2">
              {isTeacher && <p className="text-[10px] font-semibold uppercase tracking-wider px-1" style={{ color: 'var(--t-text-muted)' }}>Published</p>}
              {published.filter(p => !p.isPinned).map(p => (
                <PromptAccordion key={p.id} prompt={p} courseId={courseId} isTeacher={isTeacher} currentUserId={currentUserId} currentUserName={currentUserName} />
              ))}
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <CreatePromptModal
          courseId={courseId}
          onCreated={p => setPrompts(prev => [p, ...prev])}
          onClose={() => setShowCreate(false)}
        />
      )}
    </div>
  );
}
