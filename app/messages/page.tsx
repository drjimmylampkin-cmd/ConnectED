'use client';

import { useState, useEffect, useRef } from 'react';
import {
  MessageSquare, Send, Plus, Search, Check, CheckCheck, Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal, ModalFooter } from '@/components/ui/Modal';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { trackClient } from '@/lib/analytics/track';

interface Message { id: string; body: string; senderId: string; createdAt: string; isRead: boolean; }
interface Thread  { id: string; subject: string; participants: string[]; lastMessageAt: string; messages: Message[]; }

export default function MessagesPage() {
  const [threads, setThreads]         = useState<Thread[]>([]);
  const [active, setActive]           = useState<Thread | null>(null);
  const [loading, setLoading]         = useState(true);
  const [replyBody, setReplyBody]     = useState('');
  const [sending, setSending]         = useState(false);
  const [search, setSearch]           = useState('');
  const [showCompose, setShowCompose] = useState(false);
  const [composeSubject, setComposeSubject] = useState('');
  const [composeBody, setComposeBody]       = useState('');
  const [composeRecipients, setComposeRecipients] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'messages' });
    fetchThreads();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [active?.messages]);

  async function fetchThreads() {
    setLoading(true);
    try {
      const res = await fetch('/api/messages');
      if (res.ok) {
        const data = await res.json();
        setThreads(data.data?.threads ?? []);
      }
    } finally {
      setLoading(false);
    }
  }

  async function openThread(thread: Thread) {
    const res = await fetch(`/api/messages/${thread.id}`);
    if (res.ok) {
      const data = await res.json();
      setActive(data.data);
      setThreads(prev => prev.map(t => t.id === thread.id ? { ...t, messages: data.data.messages } : t));
    } else {
      setActive(thread);
    }
  }

  async function sendReply() {
    if (!active || !replyBody.trim()) return;
    setSending(true);
    try {
      const res = await fetch(`/api/messages/${active.id}`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ body: replyBody }),
      });
      if (res.ok) {
        const data = await res.json();
        setActive(prev => prev ? { ...prev, messages: [...prev.messages, data.data] } : prev);
        setReplyBody('');
        trackClient('message.send', { threadId: active.id });
      }
    } finally {
      setSending(false);
    }
  }

  async function composeThread() {
    if (!composeSubject.trim() || !composeBody.trim()) return;
    const recipientIds = composeRecipients.split(',').map(s => s.trim()).filter(Boolean);
    if (!recipientIds.length) return;
    setSending(true);
    try {
      const res = await fetch('/api/messages', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ subject: composeSubject, body: composeBody, recipientIds }),
      });
      if (res.ok) {
        setShowCompose(false);
        setComposeSubject(''); setComposeBody(''); setComposeRecipients('');
        fetchThreads();
        trackClient('message.compose', {});
      }
    } finally {
      setSending(false);
    }
  }

  const filtered = threads.filter(t => t.subject.toLowerCase().includes(search.toLowerCase()));
  const unread   = (t: Thread) => t.messages.some(m => !m.isRead);

  return (
    <div className="flex h-[calc(100vh-5rem)] gap-0 max-w-6xl mx-auto p-4 md:p-6">
      {/* Thread list */}
      <div className="w-80 shrink-0 flex flex-col" style={{ borderRight: '1px solid var(--t-border)' }}>
        <div className="flex items-center justify-between p-4" style={{ borderBottom: '1px solid var(--t-border)' }}>
          <h1 className="font-bold text-lg flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <MessageSquare className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            Messages
          </h1>
          <Button size="sm" icon={<Plus className="w-4 h-4" />} onClick={() => setShowCompose(true)} aria-label="Compose new message" />
        </div>

        <div className="p-3">
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search messages…"
            iconLeft={<Search className="w-4 h-4" />}
            aria-label="Search messages"
          />
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4"><ListSkeleton rows={4} /></div>
          ) : filtered.length === 0 ? (
            <EmptyState
              size="sm"
              icon={<MessageSquare className="w-full h-full" />}
              title="No messages yet"
              action={{ label: 'Compose', onClick: () => setShowCompose(true) }}
            />
          ) : filtered.map(thread => (
            <button
              key={thread.id}
              onClick={() => openThread(thread)}
              className="w-full text-left px-4 py-3 transition-colors"
              style={{
                background:  active?.id === thread.id ? 'var(--t-accent-light)' : undefined,
                borderLeft:  active?.id === thread.id ? `3px solid var(--accent)` : '3px solid transparent',
                borderBottom: '1px solid var(--t-border)',
              }}
            >
              <div className="flex items-center justify-between mb-1">
                <span className={`text-sm truncate ${unread(thread) ? 'font-semibold' : 'font-medium'}`} style={{ color: 'var(--t-text)', maxWidth: '180px' }}>
                  {thread.subject}
                </span>
                {unread(thread) && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--accent)' }} />}
              </div>
              <div className="flex items-center gap-1 text-xs" style={{ color: 'var(--t-text-muted)' }}>
                <Clock className="w-3 h-3" />
                {new Date(thread.lastMessageAt).toLocaleDateString()}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Message view */}
      <div className="flex-1 flex flex-col" style={{ background: 'var(--t-bg)' }}>
        {active ? (
          <>
            <div className="px-6 py-4 font-semibold" style={{ borderBottom: '1px solid var(--t-border)', color: 'var(--t-text)' }}>
              {active.subject}
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {active.messages.map(msg => (
                <div key={msg.id} className="flex flex-col gap-1 max-w-xl">
                  <div className="px-4 py-3 rounded-2xl text-sm" style={{
                    background: 'var(--t-surface)',
                    border:     '1px solid var(--t-border)',
                    color:      'var(--t-text)',
                  }}>
                    {msg.body}
                  </div>
                  <div className="flex items-center gap-1 text-xs px-1" style={{ color: 'var(--t-text-muted)' }}>
                    {new Date(msg.createdAt).toLocaleString()}
                    {msg.isRead ? <CheckCheck className="w-3 h-3 ml-1" style={{ color: 'var(--accent)' }} /> : <Check className="w-3 h-3 ml-1" />}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="p-4 flex gap-3" style={{ borderTop: '1px solid var(--t-border)' }}>
              <Input
                multiline
                rows={2}
                value={replyBody}
                onChange={e => setReplyBody(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendReply(); } }}
                placeholder="Write a reply… (Enter to send)"
                className="flex-1"
              />
              <Button
                onClick={sendReply}
                loading={sending}
                disabled={sending || !replyBody.trim()}
                icon={<Send className="w-4 h-4" />}
                aria-label="Send reply"
              />
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center flex-col gap-3" style={{ color: 'var(--t-text-muted)' }}>
            <MessageSquare className="w-12 h-12 opacity-30" />
            <p className="text-sm">Select a conversation</p>
          </div>
        )}
      </div>

      {/* Compose modal */}
      <Modal open={showCompose} onClose={() => setShowCompose(false)} title="New Message" maxWidth="sm">
        <div className="space-y-3">
          <Input
            label="Recipients"
            value={composeRecipients}
            onChange={e => setComposeRecipients(e.target.value)}
            placeholder="User IDs, comma-separated"
          />
          <Input
            label="Subject"
            value={composeSubject}
            onChange={e => setComposeSubject(e.target.value)}
            placeholder="Subject"
          />
          <Input
            label="Message"
            multiline
            rows={4}
            value={composeBody}
            onChange={e => setComposeBody(e.target.value)}
            placeholder="Message body…"
          />
        </div>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowCompose(false)}>Cancel</Button>
          <Button loading={sending} icon={<Send className="w-4 h-4" />} onClick={composeThread}>Send</Button>
        </ModalFooter>
      </Modal>
    </div>
  );
}
