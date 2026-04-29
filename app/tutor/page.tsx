'use client';

import { useState, useRef, useEffect } from 'react';
import {
  Brain, BookOpen, Target, Zap, CheckCircle, XCircle,
  ArrowRight, Star, Send, Loader2, RefreshCw, Paperclip,
} from 'lucide-react';
import * as Tabs from '@radix-ui/react-tabs';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { trackClient } from '@/lib/analytics/track';

// ─── study plan data ──────────────────────────────────────────────────────────

const aiStudyPlan = [
  { id: 'ai-1', subject: 'Mathematics', topic: 'Quadratic Equations', minutes: 45, priority: 'high'   as const, mastery: 35, reason: 'Quiz score 78% — gaps in factoring' },
  { id: 'ai-2', subject: 'Science',     topic: 'Cell Division - Meiosis', minutes: 35, priority: 'high'   as const, mastery: 45, reason: 'Upcoming lab requires meiosis understanding' },
  { id: 'ai-3', subject: 'Spanish',     topic: 'Preterite vs Imperfect', minutes: 25, priority: 'medium' as const, mastery: 55, reason: 'Missing vocab assignment — build foundation' },
  { id: 'ai-4', subject: 'English',     topic: 'Essay Structure',        minutes: 30, priority: 'medium' as const, mastery: 60, reason: 'Strengthen analytical writing skills' },
];

const drillQuestions = [
  { q: 'Solve: x² + 5x + 6 = 0',              options: ['x = -2, -3', 'x = 2, 3', 'x = -1, -6', 'x = 1, 6'], answer: 0 },
  { q: 'What is the discriminant of 2x² - 4x + 1?', options: ['8', '12', '16', '4'],                          answer: 0 },
  { q: '"The wind whispered" is an example of:', options: ['Personification', 'Metaphor', 'Simile', 'Alliteration'], answer: 0 },
];

// ─── chat message type ────────────────────────────────────────────────────────

interface ChatMessage { role: 'user' | 'assistant'; content: string; id: string }

// ─── component ────────────────────────────────────────────────────────────────

export default function TutorPage() {
  const [activeTab,      setActiveTab]      = useState('study-plan');
  const [drillIndex,     setDrillIndex]     = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showResult,     setShowResult]     = useState(false);
  const [score,          setScore]          = useState(0);
  const [drillStarted,   setDrillStarted]   = useState(false);

  // Chat state
  const [messages,    setMessages]    = useState<ChatMessage[]>([]);
  const [input,       setInput]       = useState('');
  const [streaming,   setStreaming]   = useState(false);
  const [subject,     setSubject]     = useState('Mathematics');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef       = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Chat send ──────────────────────────────────────────────────────────────
  async function sendMessage() {
    if (!input.trim() || streaming) return;

    const userMsg: ChatMessage = { role: 'user', content: input.trim(), id: crypto.randomUUID() };
    const history = messages.map(m => ({ role: m.role, content: m.content }));
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setStreaming(true);

    trackClient('ai.tutor_message', { subject, messageLen: userMsg.content.length });

    const assistantId = crypto.randomUUID();
    setMessages(prev => [...prev, { role: 'assistant', content: '', id: assistantId }]);

    try {
      const res = await fetch('/api/ai/tutor', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ message: userMsg.content, subject, history }),
      });

      if (!res.ok || !res.body) throw new Error('Stream failed');

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer    = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const event = JSON.parse(line.slice(6)) as { type: string; text: string };
            if (event.type === 'delta') {
              setMessages(prev => prev.map(m =>
                m.id === assistantId ? { ...m, content: m.content + event.text } : m,
              ));
            }
          } catch { /* ignore malformed lines */ }
        }
      }
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: '⚠️ Sorry, I encountered an error. Please try again.' }
          : m,
      ));
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void sendMessage(); }
  }

  // ── Drill helpers ──────────────────────────────────────────────────────────
  const currentQ = drillQuestions[drillIndex];

  function submitAnswer() {
    if (selectedAnswer === null) return;
    setShowResult(true);
    if (selectedAnswer === currentQ.answer) setScore(s => s + 1);
  }

  function nextQuestion() {
    if (drillIndex < drillQuestions.length - 1) {
      setDrillIndex(i => i + 1); setSelectedAnswer(null); setShowResult(false);
    }
  }

  function resetDrill() {
    setDrillIndex(0); setSelectedAnswer(null); setShowResult(false); setScore(0); setDrillStarted(false);
  }

  const priorityColors = { high: 'danger', medium: 'warning', low: 'default' } as const;

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <section aria-labelledby="tutor-heading">
        <h1 id="tutor-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Brain className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          AI Tutor
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>Personalized study plans, practice drills, and live AI chat</p>
      </section>

      <Tabs.Root value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <Tabs.List className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--t-tab-bg)' }} aria-label="Tutor sections">
          {[
            { value: 'study-plan', label: 'Study Plan'  },
            { value: 'drills',     label: 'Drills'      },
            { value: 'chat',       label: 'Chat'        },
          ].map(({ value, label }) => (
            <Tabs.Trigger
              key={value}
              value={value}
              className="flex-1 px-3 py-2 text-sm font-medium rounded-md transition-all data-[state=active]:font-semibold"
              style={{ color: 'var(--t-text-muted)' }}
            >
              {label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {/* ── Study Plan ─────────────────────────────────────────────────────���─ */}
        <Tabs.Content value="study-plan">
          <div className="rounded-xl p-5 text-white mb-4 neon-glow" style={{ background: `linear-gradient(135deg, var(--t-gpa-from), var(--t-gpa-to))` }}>
            <div className="flex items-center gap-2 mb-1">
              <Zap className="w-5 h-5 text-cps-gold" aria-hidden="true" />
              <span className="text-sm font-semibold">AI-Recommended Study Plan</span>
            </div>
            <p className="text-xs opacity-70">Based on your recent performance and upcoming deadlines</p>
          </div>
          <div className="space-y-3" role="list" aria-label="Study plan items">
            {aiStudyPlan.map(item => (
              <Card key={item.id} className="overflow-hidden" role="listitem">
                <div className="flex items-stretch">
                  <div className="w-1 shrink-0" style={{ background: item.priority === 'high' ? 'var(--sem-danger-text)' : item.priority === 'medium' ? 'var(--sem-warning-text)' : 'var(--t-border)' }} />
                  <CardContent className="flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>{item.topic}</h3>
                          <Badge variant={priorityColors[item.priority]}>{item.priority}</Badge>
                        </div>
                        <p className="text-xs mb-2" style={{ color: 'var(--t-text-secondary)' }}>{item.subject} · {item.minutes} min · {item.reason}</p>
                        <ProgressBar value={item.mastery} label="Mastery" color={item.mastery < 50 ? '#dc2626' : item.mastery < 70 ? '#eab308' : '#16a34a'} />
                      </div>
                      <button
                        className="shrink-0 px-3 py-1.5 text-white text-xs rounded-lg transition-colors flex items-center gap-1"
                        style={{ background: 'var(--accent)' }}
                        onClick={() => {
                          setSubject(item.subject);
                          setInput(`Help me study: ${item.topic}`);
                          setActiveTab('chat');
                        }}
                      >
                        Ask AI <ArrowRight className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </CardContent>
                </div>
              </Card>
            ))}
          </div>
        </Tabs.Content>

        {/* ── Drills ──────────────────────────────────────────────────────��─── */}
        <Tabs.Content value="drills">
          {!drillStarted ? (
            <Card>
              <CardContent className="text-center py-12">
                <Target className="w-12 h-12 mx-auto mb-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--t-text)' }}>Practice Drills</h2>
                <p className="text-sm mb-6" style={{ color: 'var(--t-text-secondary)' }}>Test your knowledge with AI-generated questions</p>
                <button onClick={() => setDrillStarted(true)} className="px-6 py-2.5 text-white rounded-lg font-medium" style={{ background: 'var(--accent)' }}>
                  Start Drill ({drillQuestions.length} questions)
                </button>
              </CardContent>
            </Card>
          ) : drillIndex === drillQuestions.length - 1 && showResult ? (
            <Card>
              <CardContent className="text-center py-12">
                <Star className="w-12 h-12 mx-auto text-cps-gold mb-4" aria-hidden="true" />
                <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--t-text)' }}>Drill Complete!</h2>
                <div className="text-3xl font-bold mb-1 neon-text" style={{ color: 'var(--accent)' }}>{score}/{drillQuestions.length}</div>
                <p className="text-sm mb-6" style={{ color: 'var(--t-text-secondary)' }}>{Math.round((score / drillQuestions.length) * 100)}% correct</p>
                <button onClick={resetDrill} className="px-6 py-2.5 text-white rounded-lg font-medium" style={{ background: 'var(--accent)' }}>
                  Try Again
                </button>
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Question {drillIndex + 1} of {drillQuestions.length}</span>
                  <Badge variant="primary">Score: {score}</Badge>
                </div>
                <ProgressBar value={drillIndex + 1} max={drillQuestions.length} className="mt-2" />
              </CardHeader>
              <CardContent>
                <h2 className="text-lg font-semibold mb-4" style={{ color: 'var(--t-text)' }}>{currentQ.q}</h2>
                <div className="space-y-2 mb-6" role="radiogroup" aria-label="Answer options">
                  {currentQ.options.map((opt, i) => {
                    let borderColor = 'var(--t-border)', bg = 'transparent';
                    if (showResult) {
                      if (i === currentQ.answer)  { borderColor = '#22c55e'; bg = 'rgba(34,197,94,0.1)'; }
                      else if (i === selectedAnswer) { borderColor = '#ef4444'; bg = 'rgba(239,68,68,0.1)'; }
                    } else if (i === selectedAnswer) {
                      borderColor = 'var(--accent)'; bg = 'var(--accent-light)';
                    }
                    return (
                      <button key={i} onClick={() => !showResult && setSelectedAnswer(i)}
                        role="radio" aria-checked={selectedAnswer === i} disabled={showResult}
                        className="w-full text-left p-3 rounded-lg text-sm transition-all flex items-center gap-3"
                        style={{ border: `2px solid ${borderColor}`, background: bg, color: 'var(--t-text)' }}>
                        <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0" style={{ border: '2px solid currentColor' }}>
                          {String.fromCharCode(65 + i)}
                        </span>
                        {opt}
                        {showResult && i === currentQ.answer    && <CheckCircle className="w-4 h-4 ml-auto" style={{ color: 'var(--sem-success-text)' }} aria-label="Correct" />}
                        {showResult && i === selectedAnswer && i !== currentQ.answer && <XCircle className="w-4 h-4 ml-auto" style={{ color: 'var(--sem-danger-text)' }} aria-label="Incorrect" />}
                      </button>
                    );
                  })}
                </div>
                <div className="flex justify-end gap-2">
                  {!showResult
                    ? <button onClick={submitAnswer} disabled={selectedAnswer === null} className="px-4 py-2 text-white rounded-lg disabled:opacity-50 text-sm" style={{ background: 'var(--accent)' }}>Submit Answer</button>
                    : <button onClick={nextQuestion} className="px-4 py-2 text-white rounded-lg text-sm flex items-center gap-1" style={{ background: 'var(--accent)' }}>Next <ArrowRight className="w-3 h-3" /></button>}
                </div>
              </CardContent>
            </Card>
          )}
        </Tabs.Content>

        {/* ── Chat ──────────────────────────────────────────────────────────── */}
        <Tabs.Content value="chat">
          <div className="rounded-2xl flex flex-col overflow-hidden" style={{ border: '1px solid var(--t-border)', height: '70vh', minHeight: 480 }}>
            {/* Chat toolbar */}
            <div className="flex items-center justify-between px-4 py-2.5 shrink-0" style={{ background: 'var(--t-surface)', borderBottom: '1px solid var(--t-border)' }}>
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <span className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>AI Tutor</span>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  className="text-xs px-2 py-1 rounded-lg outline-none"
                  style={{ background: 'var(--t-bg)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                  aria-label="Subject"
                >
                  {['Mathematics', 'English', 'Science', 'History', 'Spanish'].map(s => <option key={s}>{s}</option>)}
                </select>
                <button
                  onClick={() => setMessages([])}
                  className="p-1.5 rounded-lg"
                  style={{ color: 'var(--t-text-secondary)' }}
                  aria-label="Clear chat"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite" aria-label="Chat messages">
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                  <Brain className="w-12 h-12 opacity-30" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>Ask me anything</p>
                  <p className="text-xs max-w-xs" style={{ color: 'var(--t-text-secondary)' }}>
                    I can explain concepts, walk through problems, and give feedback on your work.
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center mt-2">
                    {['Explain quadratic equations', 'Help with essay structure', 'What is meiosis?'].map(s => (
                      <button
                        key={s}
                        onClick={() => { setInput(s); inputRef.current?.focus(); }}
                        className="px-3 py-1.5 rounded-full text-xs"
                        style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)' }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map(msg => (
                <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className="max-w-[80%] rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap"
                    style={msg.role === 'user'
                      ? { background: 'var(--accent)', color: '#fff', borderBottomRightRadius: 4 }
                      : { background: 'var(--t-surface)', border: '1px solid var(--t-border)', color: 'var(--t-text)', borderBottomLeftRadius: 4 }}
                  >
                    {msg.content || (msg.role === 'assistant' && streaming
                      ? <span className="flex items-center gap-1"><Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" /><span className="text-xs opacity-60">thinking…</span></span>
                      : null)}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="shrink-0 p-3" style={{ borderTop: '1px solid var(--t-border)', background: 'var(--t-surface)' }}>
              <div className="flex items-end gap-2">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  rows={1}
                  placeholder="Ask a question… (Enter to send)"
                  className="flex-1 resize-none rounded-xl px-3 py-2 text-sm outline-none"
                  style={{
                    background: 'var(--t-bg)',
                    border: '1px solid var(--t-border)',
                    color: 'var(--t-text)',
                    maxHeight: 120,
                    overflowY: 'auto',
                  }}
                  aria-label="Message input"
                  disabled={streaming}
                />
                <button
                  onClick={() => void sendMessage()}
                  disabled={streaming || !input.trim()}
                  className="p-2.5 rounded-xl text-white disabled:opacity-50 disabled:cursor-not-allowed shrink-0"
                  style={{ background: 'var(--accent)' }}
                  aria-label="Send message"
                >
                  {streaming
                    ? <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    : <Send     className="w-4 h-4" aria-hidden="true" />}
                </button>
              </div>
              <p className="text-[11px] mt-1 text-center" style={{ color: 'var(--t-text-secondary)' }}>
                AI responses may contain errors — always verify with your teacher.
              </p>
            </div>
          </div>
        </Tabs.Content>
      </Tabs.Root>
    </div>
  );
}
