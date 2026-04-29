'use client';

import { useState } from 'react';
import {
  Video, Mic, MicOff, Camera, CameraOff, Monitor,
  Users, Clock, Calendar, ExternalLink, Captions,
  FileText, Play, StopCircle, Radio,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { mockData } from '@/lib/data/generators';

export default function LivePage() {
  const [showTranscript, setShowTranscript] = useState(false);
  const [captionsOn, setCaptionsOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);

  const { liveSessions } = mockData;
  const activeSessions = liveSessions.filter(s => s.status === 'active');
  const upcoming = liveSessions.filter(s => s.status === 'scheduled');
  const past = liveSessions.filter(s => s.status === 'ended');

  const mockTranscript = [
    { time: '0:00', speaker: 'Ms. Rodriguez', text: 'Good morning class. Today we will review quadratic equations.' },
    { time: '0:15', speaker: 'Ms. Rodriguez', text: 'Remember, the standard form is ax² + bx + c = 0.' },
    { time: '0:31', speaker: 'Student', text: 'Can you explain when to use factoring versus the quadratic formula?' },
    { time: '0:46', speaker: 'Ms. Rodriguez', text: 'Great question. Use factoring when the equation factors neatly. Use the formula for harder problems.' },
  ];

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <section aria-labelledby="live-heading">
        <h1 id="live-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Video className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          Live Sessions
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>Join or start virtual learning sessions</p>
      </section>

      {activeSessions.length > 0 && (
        <section aria-label="Active sessions">
          {activeSessions.map(session => (
            <Card key={session.id} className="overflow-hidden" style={{ border: '2px solid rgba(34,197,94,0.3)' }}>
              <div className="px-5 py-2 flex items-center gap-2" style={{ background: 'rgba(34,197,94,0.1)' }}>
                <Radio className="w-4 h-4 animate-pulse" style={{ color: 'var(--sem-success-text)' }} aria-hidden="true" />
                <span className="text-sm font-semibold" style={{ color: 'var(--sem-success-text)' }}>Live Now</span>
              </div>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <h2 className="text-lg font-bold mb-1" style={{ color: 'var(--t-text)' }}>{session.title}</h2>
                    <div className="flex flex-wrap gap-3 text-xs mb-4" style={{ color: 'var(--t-text-secondary)' }}>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" aria-hidden="true" /> {session.participants} participants</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" aria-hidden="true" /> {session.duration} min</span>
                      <span className="flex items-center gap-1">{session.teacherName}</span>
                    </div>

                    <div
                      className="rounded-xl aspect-video mb-4 relative neon-border overflow-hidden"
                      style={{ background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%)' }}
                      role="img"
                      aria-label={`Live video: ${session.title}`}
                    >
                      {/* Course title overlay */}
                      <div className="absolute top-4 left-4 right-4 flex items-center gap-2">
                        <div className="flex items-center gap-1.5 bg-black/50 backdrop-blur-sm rounded-lg px-2.5 py-1">
                          <Radio className="w-3 h-3 animate-pulse" style={{ color: '#22c55e' }} aria-hidden="true" />
                          <span className="text-white text-xs font-semibold">LIVE</span>
                        </div>
                        <span className="text-white/80 text-xs font-medium bg-black/40 backdrop-blur-sm rounded-lg px-2.5 py-1 truncate">
                          {session.title}
                        </span>
                      </div>

                      {/* Centered waiting indicator */}
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                        <div className="w-20 h-20 rounded-full flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.08)', border: '2px solid rgba(255,255,255,0.15)' }}>
                          <Play className="w-8 h-8 text-white/70 ml-1" aria-hidden="true" />
                        </div>
                        <p className="text-white/50 text-sm">Connecting to live stream…</p>
                      </div>

                      {captionsOn && (
                        <div
                          className="absolute bottom-4 left-4 right-4 bg-black/75 text-white text-sm p-2.5 rounded-lg text-center backdrop-blur-sm"
                          aria-label="Live captions"
                          role="region"
                          aria-live="polite"
                          aria-atomic="false"
                        >
                          "Today we will review quadratic equations and factoring techniques."
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-2 mb-4" aria-label="Session controls">
                      <button onClick={() => setMicOn(!micOn)} className="p-3 rounded-full transition-colors" style={{ background: micOn ? 'var(--t-badge-bg)' : 'rgba(239,68,68,0.15)', color: micOn ? 'var(--t-text-secondary)' : '#ef4444' }} aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'} aria-pressed={!micOn}>
                        {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                      </button>
                      <button onClick={() => setCameraOn(!cameraOn)} className="p-3 rounded-full transition-colors" style={{ background: cameraOn ? 'var(--t-badge-bg)' : 'rgba(239,68,68,0.15)', color: cameraOn ? 'var(--t-text-secondary)' : '#ef4444' }} aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'} aria-pressed={!cameraOn}>
                        {cameraOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
                      </button>
                      <button onClick={() => setCaptionsOn(!captionsOn)} className="p-3 rounded-full transition-colors" style={{ background: captionsOn ? 'var(--accent-light)' : 'var(--t-badge-bg)', color: captionsOn ? 'var(--accent)' : 'var(--t-text-muted)' }} aria-label={captionsOn ? 'Turn off captions' : 'Turn on captions'} aria-pressed={captionsOn}>
                        <Captions className="w-5 h-5" />
                      </button>
                      <button onClick={() => setShowTranscript(!showTranscript)} className="p-3 rounded-full transition-colors" style={{ background: showTranscript ? 'var(--accent-light)' : 'var(--t-badge-bg)', color: showTranscript ? 'var(--accent)' : 'var(--t-text-muted)' }} aria-label={showTranscript ? 'Hide transcript' : 'Show transcript'} aria-pressed={showTranscript}>
                        <FileText className="w-5 h-5" />
                      </button>
                      <button className="p-3 rounded-full text-white transition-colors" style={{ background: 'var(--sem-danger-text)' }} aria-label="Leave session">
                        <StopCircle className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <a
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-4 py-2 text-sm text-white rounded-lg transition-colors"
                        style={{ background: 'var(--accent)' }}
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Join via {session.platform === 'teams' ? 'Teams' : 'Zoom'}
                      </a>
                    </div>
                  </div>

                  {showTranscript && (
                    <div className="md:w-72 rounded-lg p-4 space-y-3 max-h-96 overflow-y-auto" style={{ background: 'var(--t-surface-alt)' }} role="log" aria-label="Session transcript">
                      <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Transcript</h3>
                      {mockTranscript.map((seg, i) => (
                        <div key={i} className="text-xs">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="font-mono" style={{ color: 'var(--t-text-muted)' }}>{seg.time}</span>
                            <span className="font-medium" style={{ color: 'var(--t-text-secondary)' }}>{seg.speaker}</span>
                          </div>
                          <p className="pl-10" style={{ color: 'var(--t-text-secondary)' }}>{seg.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      <section aria-label="Upcoming sessions">
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Calendar className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          Upcoming Sessions
        </h2>
        <div className="space-y-2">
          {upcoming.map(s => (
            <Card key={s.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: s.platform === 'teams' ? 'var(--sem-purple-bg)' : 'var(--accent-light)', color: s.platform === 'teams' ? 'var(--sem-purple-text)' : 'var(--accent)' }} aria-hidden="true">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.title}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{s.teacherName} · {new Date(s.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {s.duration}min</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={s.platform === 'teams' ? 'purple' : 'primary'}>{s.platform}</Badge>
                {s.hasCaption && <Badge variant="info">CC</Badge>}
              </div>
            </Card>
          ))}
          {upcoming.length === 0 && (
            <Card className="p-8 text-center text-sm" style={{ color: 'var(--t-text-muted)' }}>No upcoming sessions.</Card>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section aria-label="Past sessions">
          <h2 className="text-lg font-semibold mb-3" style={{ color: 'var(--t-text)' }}>Past Sessions</h2>
          <div className="space-y-2">
            {past.map(s => (
              <Card key={s.id} className="flex items-center justify-between p-4 opacity-75">
                <div>
                  <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{s.title}</div>
                  <div className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{new Date(s.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
                </div>
                <div className="flex gap-2">
                  {s.hasRecording && <Badge variant="success">Recording</Badge>}
                  {s.hasTranscript && <Badge variant="info">Transcript</Badge>}
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
