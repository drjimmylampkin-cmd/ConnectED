'use client';

import { useState } from 'react';
import {
  Bell, CheckCheck, BookOpen, MessageSquare, AlertTriangle,
  Award, Calendar, Info, Trash2,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

type NotifType = 'grade' | 'message' | 'assignment' | 'integrity' | 'achievement' | 'announcement' | 'system';

interface Notification {
  id: string;
  type: NotifType;
  title: string;
  body: string;
  deepLink?: string;
  readAt: string | null;
  createdAt: string;
}

function timeAgo(ts: string): string {
  const diff = Date.now() - new Date(ts).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

function notifIcon(type: NotifType) {
  const cls = 'w-5 h-5';
  switch (type) {
    case 'grade':       return <Award        className={cls} style={{ color: 'var(--sem-success-text)' }} />;
    case 'message':     return <MessageSquare className={cls} style={{ color: 'var(--accent)' }} />;
    case 'assignment':  return <BookOpen      className={cls} style={{ color: 'var(--sem-warning-text)' }} />;
    case 'integrity':   return <AlertTriangle className={cls} style={{ color: 'var(--sem-danger-text)' }} />;
    case 'achievement': return <Award         className={cls} style={{ color: '#F5A800' }} />;
    case 'announcement':return <Info          className={cls} style={{ color: 'var(--accent)' }} />;
    default:            return <Bell          className={cls} style={{ color: 'var(--t-text-secondary)' }} />;
  }
}

const SEED_NOTIFICATIONS: Notification[] = [
  { id: '1', type: 'grade',       title: 'Grade Posted',        body: 'Your Algebra II quiz has been graded: 94/100.',                   deepLink: '/gradebook', readAt: null,                          createdAt: new Date(Date.now() - 3 * 60000).toISOString() },
  { id: '2', type: 'message',     title: 'New Message',         body: 'Ms. Rodriguez replied to "Help with Quadratic Equations".',        deepLink: '/messages',  readAt: null,                          createdAt: new Date(Date.now() - 28 * 60000).toISOString() },
  { id: '3', type: 'assignment',  title: 'Assignment Due Soon', body: 'Great Gatsby Essay is due in 2 days.',                             deepLink: '/courses',   readAt: null,                          createdAt: new Date(Date.now() - 2 * 3600000).toISOString() },
  { id: '4', type: 'achievement', title: 'Badge Earned!',       body: 'You earned the "Perfect Attendance" badge for March.',             deepLink: '/profile',   readAt: new Date().toISOString(),      createdAt: new Date(Date.now() - 5 * 3600000).toISOString() },
  { id: '5', type: 'announcement',title: 'School Announcement', body: 'Spring standardized testing April 22 – May 3. Check the calendar.',deepLink: '/calendar',  readAt: new Date().toISOString(),      createdAt: new Date(Date.now() - 24 * 3600000).toISOString() },
  { id: '6', type: 'integrity',   title: 'Submission Flagged',  body: 'Your Physics essay has been reviewed for integrity.',               deepLink: '/integrity', readAt: new Date().toISOString(),      createdAt: new Date(Date.now() - 48 * 3600000).toISOString() },
  { id: '7', type: 'grade',       title: 'Grade Updated',       body: 'Your English essay grade was revised to A−.',                      deepLink: '/gradebook', readAt: new Date().toISOString(),      createdAt: new Date(Date.now() - 72 * 3600000).toISOString() },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>(SEED_NOTIFICATIONS);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const unreadCount = notifications.filter(n => !n.readAt).length;
  const displayed = filter === 'unread' ? notifications.filter(n => !n.readAt) : notifications;

  function markRead(id: string) {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, readAt: new Date().toISOString() } : n));
  }

  function markAllRead() {
    setNotifications(prev => prev.map(n => ({ ...n, readAt: n.readAt ?? new Date().toISOString() })));
  }

  function dismiss(id: string) {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Bell className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            Notifications
            {unreadCount > 0 && <Badge variant="danger" size="sm">{unreadCount}</Badge>}
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Grades, messages, assignments &amp; alerts
          </p>
        </div>
        {unreadCount > 0 && (
          <button
            onClick={markAllRead}
            className="flex items-center gap-1.5 text-sm font-medium"
            style={{ color: 'var(--accent)' }}
          >
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        )}
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['all', 'unread'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className="px-4 py-1.5 rounded-full text-sm font-medium border transition-colors"
            style={{
              background: filter === f ? 'var(--accent)' : 'var(--t-card-bg)',
              borderColor: filter === f ? 'var(--accent)' : 'var(--t-border)',
              color: filter === f ? '#fff' : 'var(--t-text)',
            }}
          >
            {f === 'all' ? 'All' : `Unread (${unreadCount})`}
          </button>
        ))}
      </div>

      {/* Notification list */}
      <div className="space-y-2">
        {displayed.length === 0 && (
          <div className="text-center py-16" style={{ color: 'var(--t-text-secondary)' }}>
            <Bell className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p className="font-medium">All caught up!</p>
            <p className="text-sm mt-1">No {filter === 'unread' ? 'unread ' : ''}notifications</p>
          </div>
        )}

        {displayed.map(n => (
          <Card key={n.id} className={n.readAt ? 'opacity-70' : ''}>
            <CardContent>
              <div className="flex gap-3 items-start">
                {/* Unread dot */}
                <div className="relative mt-0.5">
                  {!n.readAt && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                      style={{ background: 'var(--sem-danger-text)' }} />
                  )}
                  <div className="w-9 h-9 rounded-full flex items-center justify-center"
                    style={{ background: 'var(--t-border)' }}>
                    {notifIcon(n.type)}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{n.title}</p>
                    <span className="text-xs flex-shrink-0" style={{ color: 'var(--t-text-secondary)' }}>
                      {timeAgo(n.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>{n.body}</p>

                  <div className="flex items-center gap-3 mt-2">
                    {n.deepLink && (
                      <a href={n.deepLink} className="text-xs font-medium" style={{ color: 'var(--accent)' }}
                        onClick={() => markRead(n.id)}>
                        View →
                      </a>
                    )}
                    {!n.readAt && (
                      <button onClick={() => markRead(n.id)} className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>
                        Mark read
                      </button>
                    )}
                    <button onClick={() => dismiss(n.id)} className="ml-auto"
                      style={{ color: 'var(--t-text-secondary)' }} title="Dismiss">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
