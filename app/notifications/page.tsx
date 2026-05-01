'use client';

import { useState, useEffect } from 'react';
import {
  Bell, CheckCheck, Trash2, BookOpen, Award, AlertTriangle, Info,
  MessageSquare, Calendar, Users,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Alert } from '@/components/ui/Alert';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { EmptyState } from '@/components/ui/EmptyState';
import { trackClient } from '@/lib/analytics/track';

interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  actionUrl: string | null;
  createdAt: string;
}

const TYPE_ICON: Record<string, React.ElementType> = {
  assignment:  BookOpen,
  achievement: Award,
  alert:       AlertTriangle,
  message:     MessageSquare,
  calendar:    Calendar,
  enrollment:  Users,
  default:     Info,
};

const TYPE_COLOR: Record<string, string> = {
  assignment:  'var(--accent)',
  achievement: 'var(--accent-secondary)',
  alert:       'var(--sem-danger-text)',
  message:     'var(--subject-language-fg)',
  calendar:    'var(--sem-info-text)',
  enrollment:  'var(--subject-language-fg)',
  default:     'var(--t-text-secondary)',
};

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading]             = useState(true);
  const [error, setError]                 = useState<string | null>(null);
  const [filter, setFilter]               = useState<'all' | 'unread'>('all');

  useEffect(() => {
    trackClient('page.view', { page: 'notifications' });
    fetchNotifications();
  }, []);

  async function fetchNotifications() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/notifications?limit=50');
      if (!res.ok) { setError('Failed to load notifications.'); return; }
      const data = await res.json();
      setNotifications(data.data?.notifications ?? []);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function markAllRead() {
    try {
      const res = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ markAll: true }) });
      if (!res.ok) { setError('Failed to mark notifications as read.'); return; }
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch {
      setError('Network error. Please try again.');
    }
  }

  async function dismiss(id: string) {
    try {
      const res = await fetch(`/api/notifications?id=${id}`, { method: 'DELETE' });
      if (!res.ok) { setError('Failed to dismiss notification.'); return; }
      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch {
      setError('Network error. Please try again.');
    }
  }

  async function markRead(id: string) {
    try {
      const res = await fetch('/api/notifications', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) });
      if (!res.ok) return; // silent — non-critical
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    } catch { /* silent */ }
  }

  const shown   = filter === 'unread' ? notifications.filter(n => !n.isRead) : notifications;
  const uncount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Bell className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Notifications
          {uncount > 0 && (
            <span className="text-xs font-bold px-2 py-0.5 rounded-full text-white" style={{ background: 'var(--accent)' }}>{uncount}</span>
          )}
        </h1>
        {uncount > 0 && (
          <Button variant="ghost" size="sm" icon={<CheckCheck className="w-4 h-4" />} onClick={markAllRead}>
            Mark all read
          </Button>
        )}
      </div>

      {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      <div className="flex gap-2">
        {(['all', 'unread'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className="px-4 py-1.5 rounded-full text-sm font-medium capitalize transition-colors"
            style={{
              background: filter === f ? 'var(--accent)' : 'var(--t-surface)',
              color:      filter === f ? 'white' : 'var(--t-text-secondary)',
              border:     `1px solid ${filter === f ? 'var(--accent)' : 'var(--t-border)'}`,
            }}>
            {f} {f === 'unread' && uncount > 0 ? `(${uncount})` : ''}
          </button>
        ))}
      </div>

      <Card>
        <CardContent className="p-0 divide-y" style={{ '--tw-divide-color': 'var(--t-border)' } as React.CSSProperties}>
          {loading ? (
            <div className="p-4"><ListSkeleton rows={5} /></div>
          ) : shown.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-full h-full" />}
              title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
              description={filter === 'unread' ? 'You\'re all caught up!' : 'Notifications will appear here when you receive them.'}
            />
          ) : shown.map(n => {
            const Icon  = TYPE_ICON[n.type] ?? TYPE_ICON.default;
            const color = TYPE_COLOR[n.type] ?? TYPE_COLOR.default;
            return (
              <div
                key={n.id}
                className="flex items-start gap-4 px-5 py-4 transition-colors"
                style={{
                  background: n.isRead ? undefined : 'var(--t-accent-light)',
                  cursor:     n.actionUrl ? 'pointer' : undefined,
                }}
                onClick={() => { if (!n.isRead) markRead(n.id); if (n.actionUrl) window.location.href = n.actionUrl; }}
              >
                <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0" style={{ background: `${color}22` }}>
                  <Icon className="w-4 h-4" style={{ color }} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className={`text-sm ${n.isRead ? 'font-medium' : 'font-semibold'} truncate`} style={{ color: 'var(--t-text)' }}>{n.title}</p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: 'var(--accent)' }} />}
                  </div>
                  <p className="text-xs line-clamp-2" style={{ color: 'var(--t-text-secondary)' }}>{n.body}</p>
                  <p className="text-[11px] mt-1" style={{ color: 'var(--t-text-muted)' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  onClick={e => { e.stopPropagation(); dismiss(n.id); }}
                  className="p-1.5 rounded-lg transition-colors shrink-0 opacity-0 group-hover:opacity-100"
                  style={{ color: 'var(--t-text-muted)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}
                  aria-label="Dismiss notification"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
