'use client';

import { useState } from 'react';
import {
  Video, Calendar, Clock, Users, Play, Plus, X,
  Mic, MicOff, VideoOff, ScreenShare, MessageSquare,
  Settings, PhoneOff, ExternalLink, CheckCircle, BarChart2,
} from 'lucide-react';
import { Badge } from '@/components/ui/Badge';

const MOCK_SESSIONS = [
  {
    id: 's1', title: 'AP English — Gatsby Discussion Live', courseTitle: 'AP English Literature',
    hostName: 'Ms. Johnson', platform: 'INTERNAL', status: 'LIVE',
    scheduledAt: new Date(Date.now() - 600000).toISOString(),
    durationMinutes: 60, participantCount: 22, maxParticipants: 28,
    settings: { allowChat: true, enableRecording: true, breakoutRooms: false },
  },
  {
    id: 's2', title: 'Calculus BC — Problem Set Review', courseTitle: 'Calculus BC',
    hostName: 'Mr. Patel', platform: 'ZOOM', status: 'SCHEDULED',
    scheduledAt: new Date(Date.now() + 3600000).toISOString(),
    durationMinutes: 45, participantCount: 0, maxParticipants: 32,
    settings: { allowChat: true, enableRecording: false, breakoutRooms: true },
  },
  {
    id: 's3', title: 'US History — Midterm Review', courseTitle: 'US History',
    hostName: 'Mr. Chen', platform: 'TEAMS', status: 'SCHEDULED',
    scheduledAt: new Date(Date.now() + 86400000).toISOString(),
    durationMinutes: 90, participantCount: 0, maxParticipants: 30,
    settings: { allowChat: true, enableRecording: true, breakoutRooms: true },
  },
  {
    id: 's4', title: 'Chemistry Lab Safety Overview', courseTitle: 'Chemistry',
    hostName: 'Dr. Williams', platform: 'INTERNAL', status: 'ENDED',
    scheduledAt: new Date(Date.now() - 7200000).toISOString(),
    durationMinutes: 30, participantCount: 27, maxParticipants: 28,
    settings: { allowChat: false, enableRecording: true, breakoutRooms: false },
  },
];

const PLATFORM_LABELS: Record<string, string> = {
  INTERNAL: 'ConnectED Live', ZOOM: 'Zoom', TEAMS: 'Microsoft Teams', MEET: 'Google Meet',
};

const PLATFORM_COLORS: Record<string, string> = {
  INTERNAL: 'var(--accent)', ZOOM: '#2D8CFF', TEAMS: '#5059C9', MEET: '#34A853',
};

const STATUS_VARIANT: Record<string, 'danger' | 'warning' | 'success' | 'default'> = {
  LIVE: 'danger', SCHEDULED: 'warning', ENDED: 'default', CANCELLED: 'default',
};

function formatScheduledTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = Date.now();
  const diff = date.getTime() - now;
  if (Math.abs(diff) < 60000) return 'Just started';
  if (diff > 0 && diff < 3600000) return `In ${Math.floor(diff / 60000)}m`;
  if (diff > 0 && diff < 86400000) return `Today at ${date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  if (diff > 0) return date.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  return `Ended ${Math.floor(Math.abs(diff) / 3600000)}h ago`;
}

function LiveSessionUI({ session, onExit }: { session: typeof MOCK_SESSIONS[0]; onExit: () => void }) {
  const [micOn, setMicOn] = useState(false);
  const [camOn, setCamOn] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatMessages, setChatMessages] = useState([
    { user: 'Ms. Johnson', text: 'Welcome everyone! Let\'s start with a quick recap.', time: '10:02 AM' },
    { user: 'Alex J.', text: 'Ready!', time: '10:02 AM' },
    { user: 'Riley B.', text: 'Can you share your screen?', time: '10:03 AM' },
  ]);

  const sendMessage = () => {
    if (chatMessage.trim()) {
      setChatMessages(prev => [...prev, { user: 'You', text: chatMessage, time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }]);
      setChatMessage('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col" style={{ background: '#0f0f0f' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b" style={{ borderColor: '#333' }}>
        <div className="flex items-center gap-3">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
          <span className="text-sm font-medium text-white">{session.title}</span>
          <Badge variant="danger">LIVE</Badge>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400"><Users className="w-3 h-3 inline mr-1" />{session.participantCount} participants</span>
          <button onClick={onExit} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-white bg-red-600 hover:bg-red-700">
            <PhoneOff className="w-4 h-4" />
            Leave
          </button>
        </div>
      </div>

      {/* Main area */}
      <div className="flex flex-1 overflow-hidden">
        {/* Video area */}
        <div className="flex-1 flex items-center justify-center" style={{ background: '#1a1a1a' }}>
          <div className="text-center space-y-4">
            <div className="w-32 h-32 rounded-full mx-auto flex items-center justify-center text-4xl font-bold" style={{ background: '#333', color: '#fff' }}>
              {session.hostName.charAt(0)}
            </div>
            <p className="text-white text-sm">{session.hostName} (Host)</p>
            {!camOn && (
              <div className="flex items-center gap-2 text-gray-500 text-xs">
                <VideoOff className="w-4 h-4" />
                Camera off
              </div>
            )}
          </div>
        </div>

        {/* Chat panel */}
        {showChat && (
          <div className="w-72 flex flex-col border-l" style={{ borderColor: '#333', background: '#111' }}>
            <div className="px-4 py-3 border-b" style={{ borderColor: '#333' }}>
              <span className="text-sm font-medium text-white">Chat</span>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {chatMessages.map((msg, i) => (
                <div key={i}>
                  <div className="text-xs text-gray-500">{msg.user} · {msg.time}</div>
                  <div className="text-sm text-white mt-0.5">{msg.text}</div>
                </div>
              ))}
            </div>
            <div className="p-3 border-t" style={{ borderColor: '#333' }}>
              <div className="flex gap-2">
                <input
                  value={chatMessage}
                  onChange={e => setChatMessage(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && sendMessage()}
                  placeholder="Type a message..."
                  className="flex-1 px-2 py-1.5 text-sm rounded text-white focus:outline-none"
                  style={{ background: '#333' }}
                />
                <button onClick={sendMessage} className="px-2 py-1.5 rounded" style={{ background: 'var(--accent)' }}>
                  <MessageSquare className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-4 py-4 border-t" style={{ borderColor: '#333', background: '#0f0f0f' }}>
        <button onClick={() => setMicOn(v => !v)} className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: micOn ? 'var(--accent)' : '#333' }} aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'}>
          {micOn ? <Mic className="w-5 h-5 text-white" /> : <MicOff className="w-5 h-5 text-gray-400" />}
        </button>
        <button onClick={() => setCamOn(v => !v)} className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: camOn ? 'var(--accent)' : '#333' }} aria-label={camOn ? 'Turn off camera' : 'Turn on camera'}>
          {camOn ? <Video className="w-5 h-5 text-white" /> : <VideoOff className="w-5 h-5 text-gray-400" />}
        </button>
        <button className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: '#333' }} aria-label="Share screen">
          <ScreenShare className="w-5 h-5 text-gray-400" />
        </button>
        <button onClick={() => setShowChat(v => !v)} className="w-12 h-12 rounded-full flex items-center justify-center" style={{ background: showChat ? 'var(--accent)' : '#333' }} aria-label={showChat ? 'Close chat' : 'Open chat'}>
          <MessageSquare className="w-5 h-5 text-white" />
        </button>
      </div>
    </div>
  );
}

export default function VideoPage() {
  const [activeSession, setActiveSession] = useState<typeof MOCK_SESSIONS[0] | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSession, setNewSession] = useState({ title: '', courseTitle: '', platform: 'INTERNAL', durationMinutes: 60 });

  if (activeSession) {
    return <LiveSessionUI session={activeSession} onExit={() => setActiveSession(null)} />;
  }

  const liveSessions = MOCK_SESSIONS.filter(s => s.status === 'LIVE');
  const upcomingSessions = MOCK_SESSIONS.filter(s => s.status === 'SCHEDULED');
  const pastSessions = MOCK_SESSIONS.filter(s => s.status === 'ENDED');

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">
      <section aria-labelledby="video-heading">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 id="video-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <Video className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              Live Video Sessions
            </h1>
            <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
              Live classes, office hours, and study sessions
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white"
            style={{ background: 'var(--accent)' }}
          >
            {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            {showCreateForm ? 'Cancel' : 'Schedule Session'}
          </button>
        </div>
      </section>

      {showCreateForm && (
        <div className="rounded-xl p-5 space-y-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--accent)' }}>
          <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Schedule New Session</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { label: 'Session Title', key: 'title', type: 'text', placeholder: 'e.g., Algebra Review' },
              { label: 'Course', key: 'courseTitle', type: 'text', placeholder: 'e.g., Algebra II' },
            ].map(({ label, key, type, placeholder }) => (
              <div key={key}>
                <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>{label}</label>
                <input type={type} value={(newSession as Record<string, string | number>)[key] as string} onChange={e => setNewSession(prev => ({ ...prev, [key]: e.target.value }))} placeholder={placeholder}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Platform</label>
              <select value={newSession.platform} onChange={e => setNewSession(prev => ({ ...prev, platform: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
                style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}>
                {Object.entries(PLATFORM_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Duration (minutes)</label>
              <input type="number" min={5} max={480} value={newSession.durationMinutes} onChange={e => setNewSession(prev => ({ ...prev, durationMinutes: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none"
                style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowCreateForm(false)} className="px-4 py-2 rounded-lg text-sm" style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>Cancel</button>
            <button onClick={() => { if (newSession.title) setShowCreateForm(false); }} className="px-4 py-2 rounded-lg text-sm text-white" style={{ background: 'var(--accent)' }}>
              Schedule
            </button>
          </div>
        </div>
      )}

      {/* LIVE NOW */}
      {liveSessions.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" aria-hidden="true" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--sem-danger-text)' }}>LIVE NOW</h2>
          </div>
          {liveSessions.map(session => (
            <div key={session.id} className="rounded-xl p-4 flex items-center gap-4" style={{ background: 'var(--t-surface)', border: '2px solid var(--sem-danger-text)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: '#fef2f2' }}>
                <Video className="w-6 h-6 text-red-500" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{session.title}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{session.courseTitle} · {session.hostName}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
                  <Users className="w-3 h-3 inline mr-1" />{session.participantCount}/{session.maxParticipants} · {PLATFORM_LABELS[session.platform]}
                </div>
              </div>
              <button onClick={() => setActiveSession(session)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-white font-medium"
                style={{ background: 'var(--sem-danger-text)' }}>
                <Play className="w-4 h-4" />
                Join
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Upcoming */}
      {upcomingSessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text-secondary)' }}>UPCOMING</h2>
          {upcomingSessions.map(session => (
            <div key={session.id} className="rounded-xl p-4 flex items-center gap-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${PLATFORM_COLORS[session.platform]}15` }}>
                <Video className="w-6 h-6" style={{ color: PLATFORM_COLORS[session.platform] }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{session.title}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{session.courseTitle} · {session.hostName}</div>
                <div className="flex items-center gap-3 mt-1 text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  <span><Calendar className="w-3 h-3 inline mr-1" />{formatScheduledTime(session.scheduledAt)}</span>
                  <span><Clock className="w-3 h-3 inline mr-1" />{session.durationMinutes} min</span>
                  <span>{PLATFORM_LABELS[session.platform]}</span>
                </div>
                <div className="flex gap-2 mt-1">
                  {session.settings.enableRecording && <Badge variant="default">Recording</Badge>}
                  {session.settings.breakoutRooms && <Badge variant="default">Breakout Rooms</Badge>}
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                {session.platform === 'INTERNAL' ? (
                  <button className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: 'var(--accent)', color: '#fff' }}>
                    <Play className="w-3 h-3" />
                    Join
                  </button>
                ) : (
                  <a href="#" className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: PLATFORM_COLORS[session.platform], color: '#fff' }}>
                    <ExternalLink className="w-3 h-3" />
                    Open {session.platform}
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Past sessions */}
      {pastSessions.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text-secondary)' }}>PAST SESSIONS</h2>
          {pastSessions.map(session => (
            <div key={session.id} className="rounded-xl p-4 flex items-center gap-4 opacity-75" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--t-surface-alt)' }}>
                <CheckCircle className="w-5 h-5" style={{ color: 'var(--t-text-muted)' }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{session.title}</div>
                <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{session.courseTitle} · {formatScheduledTime(session.scheduledAt)}</div>
                <div className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
                  <Users className="w-3 h-3 inline mr-1" />{session.participantCount} attended · {session.durationMinutes} min
                </div>
              </div>
              <div className="flex gap-2 shrink-0">
                {session.settings.enableRecording && (
                  <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs" style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
                    <Play className="w-3 h-3" />
                    Recording
                  </button>
                )}
                <button className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs" style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}>
                  <BarChart2 className="w-3 h-3" />
                  Report
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
