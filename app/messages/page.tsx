'use client';

import { useState } from 'react';
import {
  Send, Search, Plus, ChevronLeft, Globe, User, Users,
  Paperclip, CheckCheck, Clock,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { mockData } from '@/lib/data/generators';

interface Message {
  id: string;
  senderId: string;
  senderName: string;
  content: string;
  translatedContent?: string;
  originalLocale: string;
  timestamp: string;
}

interface Thread {
  id: string;
  participants: string[];
  subject: string;
  messages: Message[];
  unread?: number;
}

const SELF_ID = 'student-1';
const SELF_NAME = 'Jordan Williams';

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function MessagesPage() {
  const [threads, setThreads] = useState<Thread[]>(
    mockData.messageThreads.map((t, i) => ({ ...t, unread: i === 0 ? 2 : 0 }))
  );
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [body, setBody] = useState('');
  const [showTranslation, setShowTranslation] = useState<Set<string>>(new Set());
  const [showCompose, setShowCompose] = useState(false);
  const [newSubject, setNewSubject] = useState('');
  const [newTo, setNewTo] = useState('');

  const activeThread = threads.find(t => t.id === activeThreadId);

  const filtered = threads.filter(t =>
    t.subject.toLowerCase().includes(search.toLowerCase()) ||
    t.participants.some(p => p.toLowerCase().includes(search.toLowerCase()))
  );

  function openThread(id: string) {
    setActiveThreadId(id);
    setThreads(prev => prev.map(t => t.id === id ? { ...t, unread: 0 } : t));
  }

  function sendReply() {
    if (!body.trim() || !activeThreadId) return;
    const msg: Message = {
      id: `msg-${Date.now()}`,
      senderId: SELF_ID,
      senderName: SELF_NAME,
      content: body.trim(),
      originalLocale: 'en',
      timestamp: new Date().toISOString(),
    };
    setThreads(prev => prev.map(t =>
      t.id === activeThreadId ? { ...t, messages: [...t.messages, msg] } : t
    ));
    setBody('');
  }

  function sendNewThread() {
    if (!newSubject.trim() || !newTo.trim() || !body.trim()) return;
    const thread: Thread = {
      id: `thread-${Date.now()}`,
      participants: [SELF_NAME, newTo],
      subject: newSubject,
      unread: 0,
      messages: [{
        id: `msg-${Date.now()}`,
        senderId: SELF_ID,
        senderName: SELF_NAME,
        content: body.trim(),
        originalLocale: 'en',
        timestamp: new Date().toISOString(),
      }],
    };
    setThreads(prev => [thread, ...prev]);
    setActiveThreadId(thread.id);
    setShowCompose(false);
    setNewSubject('');
    setNewTo('');
    setBody('');
  }

  function toggleTranslation(id: string) {
    setShowTranslation(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  const totalUnread = threads.reduce((s, t) => s + (t.unread ?? 0), 0);

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            Message Center
            {totalUnread > 0 && (
              <Badge variant="danger" size="sm">{totalUnread}</Badge>
            )}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Secure messaging between students, teachers &amp; families
          </p>
        </div>
        <button
          onClick={() => { setShowCompose(true); setActiveThreadId(null); }}
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white"
          style={{ background: 'var(--accent)' }}
        >
          <Plus className="w-4 h-4" /> New Message
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ minHeight: '70vh' }}>
        {/* Thread list */}
        <div className="lg:col-span-1 space-y-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: 'var(--t-text-secondary)' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search messages…"
              className="w-full pl-9 pr-3 py-2 rounded-lg text-sm border outline-none"
              style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
            />
          </div>

          {filtered.map(thread => {
            const last = thread.messages[thread.messages.length - 1];
            const other = thread.participants.filter(p => p !== SELF_NAME);
            const isActive = thread.id === activeThreadId;
            return (
              <button
                key={thread.id}
                onClick={() => openThread(thread.id)}
                className="w-full text-left p-3 rounded-lg border transition-colors"
                style={{
                  background: isActive ? 'var(--accent)' : 'var(--t-card-bg)',
                  borderColor: isActive ? 'var(--accent)' : 'var(--t-border)',
                  color: isActive ? '#fff' : 'var(--t-text)',
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{ background: isActive ? 'rgba(255,255,255,0.2)' : 'var(--t-border)' }}>
                      <User className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{other.join(', ')}</p>
                      <p className="text-xs truncate" style={{ color: isActive ? 'rgba(255,255,255,0.7)' : 'var(--t-text-secondary)' }}>
                        {thread.subject}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className="text-xs" style={{ color: isActive ? 'rgba(255,255,255,0.6)' : 'var(--t-text-secondary)' }}>
                      {timeAgo(last.timestamp)}
                    </span>
                    {(thread.unread ?? 0) > 0 && (
                      <span className="w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold text-white"
                        style={{ background: isActive ? 'rgba(255,255,255,0.3)' : 'var(--sem-danger-text)' }}>
                        {thread.unread}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs mt-1.5 truncate" style={{ color: isActive ? 'rgba(255,255,255,0.7)' : 'var(--t-text-secondary)' }}>
                  {last.content}
                </p>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <p className="text-sm text-center py-8" style={{ color: 'var(--t-text-secondary)' }}>No threads found</p>
          )}
        </div>

        {/* Thread view or compose */}
        <div className="lg:col-span-2">
          {showCompose ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>New Message</h2>
                  <button onClick={() => setShowCompose(false)} style={{ color: 'var(--t-text-secondary)' }}>
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--t-text-secondary)' }}>To</label>
                    <input value={newTo} onChange={e => setNewTo(e.target.value)}
                      placeholder="Teacher or staff name…"
                      className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                      style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--t-text-secondary)' }}>Subject</label>
                    <input value={newSubject} onChange={e => setNewSubject(e.target.value)}
                      placeholder="Message subject…"
                      className="w-full px-3 py-2 rounded-lg text-sm border outline-none"
                      style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }} />
                  </div>
                  <div>
                    <label className="text-xs font-medium block mb-1" style={{ color: 'var(--t-text-secondary)' }}>Message</label>
                    <textarea value={body} onChange={e => setBody(e.target.value)}
                      placeholder="Write your message…" rows={5}
                      className="w-full px-3 py-2 rounded-lg text-sm border outline-none resize-none"
                      style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }} />
                  </div>
                  <button onClick={sendNewThread}
                    disabled={!newSubject.trim() || !newTo.trim() || !body.trim()}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium text-white disabled:opacity-50"
                    style={{ background: 'var(--accent)' }}>
                    <Send className="w-4 h-4" /> Send
                  </button>
                </div>
              </CardContent>
            </Card>
          ) : activeThread ? (
            <div className="flex flex-col" style={{ height: '70vh' }}>
              {/* Header */}
              <div className="flex items-center gap-3 pb-3 mb-3 border-b" style={{ borderColor: 'var(--t-border)' }}>
                <button className="lg:hidden" onClick={() => setActiveThreadId(null)}>
                  <ChevronLeft className="w-5 h-5" style={{ color: 'var(--t-text-secondary)' }} />
                </button>
                <div className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{ background: 'var(--accent)', color: '#fff' }}>
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
                    {activeThread.participants.filter(p => p !== SELF_NAME).join(', ')}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{activeThread.subject}</p>
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto space-y-4 pr-1">
                {activeThread.messages.map(msg => {
                  const isSelf = msg.senderId === SELF_ID;
                  const hasTranslation = !!msg.translatedContent;
                  const showingTranslation = showTranslation.has(msg.id);
                  return (
                    <div key={msg.id} className={`flex ${isSelf ? 'justify-end' : 'justify-start'}`}>
                      <div className="max-w-[75%] space-y-1">
                        {!isSelf && (
                          <p className="text-xs font-medium" style={{ color: 'var(--t-text-secondary)' }}>{msg.senderName}</p>
                        )}
                        <div className="px-3 py-2 rounded-2xl text-sm"
                          style={{
                            background: isSelf ? 'var(--accent)' : 'var(--t-border)',
                            color: isSelf ? '#fff' : 'var(--t-text)',
                            borderBottomRightRadius: isSelf ? 4 : undefined,
                            borderBottomLeftRadius: !isSelf ? 4 : undefined,
                          }}>
                          {showingTranslation && msg.translatedContent ? msg.translatedContent : msg.content}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                            {timeAgo(msg.timestamp)}
                          </span>
                          {isSelf && <CheckCheck className="w-3 h-3" style={{ color: 'var(--sem-success-text)' }} />}
                          {hasTranslation && (
                            <button onClick={() => toggleTranslation(msg.id)}
                              className="flex items-center gap-1 text-xs"
                              style={{ color: 'var(--accent)' }}>
                              <Globe className="w-3 h-3" />
                              {showingTranslation ? 'Original' : 'Translate'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply box */}
              <div className="pt-3 mt-3 border-t" style={{ borderColor: 'var(--t-border)' }}>
                <div className="flex gap-2 items-end">
                  <textarea
                    value={body}
                    onChange={e => setBody(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
                    placeholder="Type a message… (Enter to send)"
                    rows={2}
                    className="flex-1 px-3 py-2 rounded-xl text-sm border outline-none resize-none"
                    style={{ background: 'var(--t-card-bg)', borderColor: 'var(--t-border)', color: 'var(--t-text)' }}
                  />
                  <div className="flex gap-1">
                    <button className="p-2 rounded-lg" style={{ color: 'var(--t-text-secondary)' }} title="Attach file">
                      <Paperclip className="w-4 h-4" />
                    </button>
                    <button
                      onClick={sendReply}
                      disabled={!body.trim()}
                      className="p-2 rounded-lg text-white disabled:opacity-40"
                      style={{ background: 'var(--accent)' }}
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full" style={{ minHeight: '50vh' }}>
              <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                style={{ background: 'var(--t-border)' }}>
                <Send className="w-8 h-8" style={{ color: 'var(--t-text-secondary)' }} />
              </div>
              <p className="font-medium" style={{ color: 'var(--t-text)' }}>Select a conversation</p>
              <p className="text-sm mt-1" style={{ color: 'var(--t-text-secondary)' }}>
                or click New Message to start one
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
