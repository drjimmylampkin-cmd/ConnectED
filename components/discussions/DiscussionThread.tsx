'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MessageCircle, ChevronDown, ChevronUp, Star, AlertTriangle,
  Send, Loader2, Award, BookOpen, Clock,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

// ─── Types (subset of API response) ──────────────────────────────────────────

export interface Reply {
  id: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  body: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: 'teacher' | 'student';
  body: string;
  wordCount: number;
  isExampleHigh: boolean;
  isExampleLow: boolean;
  score: number | null;
  feedback: string | null;
  status: string;
  createdAt: string;
  replies: Reply[];
}

interface DiscussionThreadProps {
  post: Post;
  minWords: number;
  pointsPossible: number;
  isTeacher: boolean;
  currentUserId: string;
  onReplySubmit: (postId: string, body: string) => Promise<void>;
}

// ─── Time helper ──────────────────────────────────────────────────────────────

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60_000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function DiscussionThread({
  post, minWords, pointsPossible, isTeacher, currentUserId, onReplySubmit,
}: DiscussionThreadProps) {
  const [expanded,   setExpanded]   = useState(false);
  const [showReply,  setShowReply]  = useState(false);
  const [replyText,  setReplyText]  = useState('');
  const [submitting, setSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (showReply) textareaRef.current?.focus();
  }, [showReply]);

  const isMine       = post.authorId === currentUserId;
  const metWord      = post.wordCount >= minWords;
  const showLowFlag  = isTeacher && post.isExampleLow;

  async function submitReply() {
    const text = replyText.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      await onReplySubmit(post.id, text);
      setReplyText('');
      setShowReply(false);
      setExpanded(true);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        border: `1px solid ${
          post.isExampleHigh ? 'var(--sem-success-border)'
          : showLowFlag      ? 'var(--sem-warning-border)'
          : 'var(--t-border)'
        }`,
        background: post.isExampleHigh ? 'color-mix(in srgb, var(--sem-success-bg) 40%, var(--t-surface))'
                  : showLowFlag        ? 'color-mix(in srgb, var(--sem-warning-bg) 30%, var(--t-surface))'
                  : 'var(--t-surface)',
      }}
    >
      {/* Exemplar banners */}
      {post.isExampleHigh && (
        <div className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold" style={{ background: 'var(--sem-success-bg)', color: 'var(--sem-success-text)', borderBottom: '1px solid var(--sem-success-border)' }}>
          <Star className="w-3 h-3" /> High-Quality Exemplar
        </div>
      )}
      {showLowFlag && (
        <div className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold" style={{ background: 'var(--sem-warning-bg)', color: 'var(--sem-warning-text)', borderBottom: '1px solid var(--sem-warning-border)' }}>
          <AlertTriangle className="w-3 h-3" /> Low-Quality Example (teacher view)
        </div>
      )}

      {/* Post header */}
      <div className="px-4 pt-3.5 pb-2 flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold shrink-0 text-white"
            style={{ background: post.authorRole === 'teacher' ? 'var(--accent)' : 'var(--t-text-secondary)' }}
            aria-hidden="true"
          >
            {post.authorName.charAt(0)}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-semibold truncate" style={{ color: 'var(--t-text)' }}>{post.authorName}</span>
              {post.authorRole === 'teacher' && <Badge variant="info">teacher</Badge>}
              {isMine && <Badge variant="default">you</Badge>}
            </div>
            <div className="flex items-center gap-2 text-[10px]" style={{ color: 'var(--t-text-muted)' }}>
              <Clock className="w-2.5 h-2.5" />
              {relativeTime(post.createdAt)}
              <span>·</span>
              <span className={metWord ? '' : 'font-semibold'} style={{ color: metWord ? undefined : 'var(--sem-warning-text)' }}>
                {post.wordCount} words {!metWord && `(min ${minWords})`}
              </span>
            </div>
          </div>
        </div>

        {/* Score chip */}
        {post.score !== null && (
          <div className="shrink-0 flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full" style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
            <Award className="w-3 h-3" /> {post.score}/{pointsPossible}
          </div>
        )}
      </div>

      {/* Post body */}
      <div className="px-4 pb-3 text-sm leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--t-text-secondary)' }}>
        {post.body}
      </div>

      {/* Teacher feedback */}
      {post.feedback && (
        <div className="mx-4 mb-3 p-3 rounded-lg text-xs leading-relaxed" style={{ background: 'var(--t-accent-light)', color: 'var(--accent)', border: '1px solid color-mix(in srgb, var(--accent) 20%, transparent)' }}>
          <p className="font-semibold mb-0.5">Instructor Feedback</p>
          {post.feedback}
        </div>
      )}

      {/* Replies section */}
      {post.replies.length > 0 && (
        <div className="border-t" style={{ borderColor: 'var(--t-border)' }}>
          <button
            onClick={() => setExpanded(e => !e)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors"
            style={{ color: 'var(--t-text-secondary)', background: 'var(--t-surface-alt)' }}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {post.replies.length} {post.replies.length === 1 ? 'reply' : 'replies'}
            {expanded ? <ChevronUp className="w-3 h-3 ml-auto" /> : <ChevronDown className="w-3 h-3 ml-auto" />}
          </button>

          {expanded && (
            <div className="space-y-0" style={{ borderTop: '1px solid var(--t-border)' }}>
              {post.replies.map((reply, i) => (
                <div
                  key={reply.id}
                  className="px-4 py-3 flex gap-2.5"
                  style={{ borderBottom: i < post.replies.length - 1 ? '1px solid var(--t-border)' : undefined }}
                >
                  <div
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 text-white mt-0.5"
                    style={{ background: reply.authorRole === 'teacher' ? 'var(--accent)' : 'var(--t-text-muted)' }}
                  >
                    {reply.authorName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-xs font-semibold" style={{ color: 'var(--t-text)' }}>{reply.authorName}</span>
                      {reply.authorRole === 'teacher' && <Badge variant="info">teacher</Badge>}
                      <span className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{relativeTime(reply.createdAt)}</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--t-text-secondary)' }}>{reply.body}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Reply form */}
      <div className="border-t" style={{ borderColor: 'var(--t-border)' }}>
        {!showReply ? (
          <button
            onClick={() => setShowReply(true)}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-xs font-medium transition-colors"
            style={{ color: 'var(--accent)', background: 'transparent' }}
          >
            <MessageCircle className="w-3.5 h-3.5" /> Reply to this post
          </button>
        ) : (
          <div className="p-3 space-y-2">
            <textarea
              ref={textareaRef}
              value={replyText}
              onChange={e => setReplyText(e.target.value)}
              placeholder="Write a substantive reply that advances the conversation…"
              rows={3}
              className="w-full px-3 py-2 rounded-lg text-xs leading-relaxed resize-none outline-none"
              style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
              onFocus={e => {
                e.currentTarget.style.borderColor  = 'var(--accent)';
                e.currentTarget.style.boxShadow    = '0 0 0 2px color-mix(in srgb, var(--accent) 20%, transparent)';
              }}
              onBlur={e => {
                e.currentTarget.style.borderColor = 'var(--t-input-border)';
                e.currentTarget.style.boxShadow   = 'none';
              }}
            />
            <div className="flex items-center gap-2 justify-end">
              <button
                onClick={() => { setShowReply(false); setReplyText(''); }}
                className="px-3 py-1.5 text-xs rounded-lg"
                style={{ color: 'var(--t-text-secondary)', background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}
              >
                Cancel
              </button>
              <button
                onClick={() => void submitReply()}
                disabled={!replyText.trim() || submitting}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-white transition-colors disabled:opacity-50"
                style={{ background: 'var(--accent)' }}
              >
                {submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
                {submitting ? 'Sending…' : 'Reply'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
