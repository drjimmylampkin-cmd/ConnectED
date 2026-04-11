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
        <h1 id="live-heading" className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Video className="w-6 h-6 text-cps-blue" aria-hidden="true" />
          Live Sessions
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Join or start virtual learning sessions</p>
      </section>

      {activeSessions.length > 0 && (
        <section aria-label="Active sessions">
          {activeSessions.map(session => (
            <Card key={session.id} className="border-2 border-green-200 overflow-hidden">
              <div className="bg-green-50 px-5 py-2 flex items-center gap-2">
                <Radio className="w-4 h-4 text-green-600 animate-pulse" aria-hidden="true" />
                <span className="text-sm font-semibold text-green-700">Live Now</span>
              </div>
              <CardContent>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <h2 className="text-lg font-bold text-gray-900 mb-1">{session.title}</h2>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-4">
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" aria-hidden="true" /> {session.participants} participants</span>
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" aria-hidden="true" /> {session.duration} min</span>
                      <span className="flex items-center gap-1">{session.teacherName}</span>
                    </div>

                    <div className="bg-gray-900 rounded-xl aspect-video flex items-center justify-center mb-4 relative">
                      <Play className="w-16 h-16 text-white/50" aria-hidden="true" />
                      {captionsOn && (
                        <div className="absolute bottom-4 left-4 right-4 bg-black/70 text-white text-sm p-2 rounded-lg text-center" role="status" aria-live="polite">
                          "Today we will review quadratic equations and factoring techniques."
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-center gap-2 mb-4" aria-label="Session controls">
                      <button onClick={() => setMicOn(!micOn)} className={`p-3 rounded-full ${micOn ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-600'}`} aria-label={micOn ? 'Mute microphone' : 'Unmute microphone'} aria-pressed={!micOn}>
                        {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
                      </button>
                      <button onClick={() => setCameraOn(!cameraOn)} className={`p-3 rounded-full ${cameraOn ? 'bg-gray-100 text-gray-700' : 'bg-red-100 text-red-600'}`} aria-label={cameraOn ? 'Turn off camera' : 'Turn on camera'} aria-pressed={!cameraOn}>
                        {cameraOn ? <Camera className="w-5 h-5" /> : <CameraOff className="w-5 h-5" />}
                      </button>
                      <button onClick={() => setCaptionsOn(!captionsOn)} className={`p-3 rounded-full ${captionsOn ? 'bg-blue-100 text-cps-blue' : 'bg-gray-100 text-gray-500'}`} aria-label={captionsOn ? 'Turn off captions' : 'Turn on captions'} aria-pressed={captionsOn}>
                        <Captions className="w-5 h-5" />
                      </button>
                      <button onClick={() => setShowTranscript(!showTranscript)} className={`p-3 rounded-full ${showTranscript ? 'bg-blue-100 text-cps-blue' : 'bg-gray-100 text-gray-500'}`} aria-label={showTranscript ? 'Hide transcript' : 'Show transcript'} aria-pressed={showTranscript}>
                        <FileText className="w-5 h-5" />
                      </button>
                      <button className="p-3 rounded-full bg-red-500 text-white hover:bg-red-600" aria-label="Leave session">
                        <StopCircle className="w-5 h-5" />
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <a
                        href={session.meetingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 px-4 py-2 text-sm bg-cps-blue text-white rounded-lg hover:bg-cps-blue-dark transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        Join via {session.platform === 'teams' ? 'Teams' : 'Zoom'}
                      </a>
                    </div>
                  </div>

                  {showTranscript && (
                    <div className="md:w-72 bg-gray-50 rounded-lg p-4 space-y-3 max-h-96 overflow-y-auto" role="log" aria-label="Session transcript">
                      <h3 className="text-sm font-semibold text-gray-900">Transcript</h3>
                      {mockTranscript.map((seg, i) => (
                        <div key={i} className="text-xs">
                          <div className="flex items-center gap-2 mb-0.5">
                            <span className="text-gray-400 font-mono">{seg.time}</span>
                            <span className="font-medium text-gray-700">{seg.speaker}</span>
                          </div>
                          <p className="text-gray-600 pl-10">{seg.text}</p>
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
        <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
          <Calendar className="w-4 h-4 text-cps-blue" aria-hidden="true" />
          Upcoming Sessions
        </h2>
        <div className="space-y-2">
          {upcoming.map(s => (
            <Card key={s.id} className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${s.platform === 'teams' ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`} aria-hidden="true">
                  <Video className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-medium text-gray-900">{s.title}</div>
                  <div className="text-xs text-gray-500">{s.teacherName} · {new Date(s.startTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })} · {s.duration}min</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={s.platform === 'teams' ? 'purple' : 'primary'}>{s.platform}</Badge>
                {s.hasCaption && <Badge variant="info">CC</Badge>}
              </div>
            </Card>
          ))}
          {upcoming.length === 0 && (
            <Card className="p-8 text-center text-gray-400 text-sm">No upcoming sessions.</Card>
          )}
        </div>
      </section>

      {past.length > 0 && (
        <section aria-label="Past sessions">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">Past Sessions</h2>
          <div className="space-y-2">
            {past.map(s => (
              <Card key={s.id} className="flex items-center justify-between p-4 opacity-75">
                <div>
                  <div className="text-sm font-medium text-gray-900">{s.title}</div>
                  <div className="text-xs text-gray-500">{new Date(s.startTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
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
