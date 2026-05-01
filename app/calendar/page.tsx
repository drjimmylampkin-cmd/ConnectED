'use client';

import { useState, useEffect, useRef } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Plus, BookOpen, Video, Flag, X, Loader2 } from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { trackClient } from '@/lib/analytics/track';

interface CalendarEvent {
  id: string;
  title: string;
  date: string;        // YYYY-MM-DD
  time?: string;       // HH:MM
  type: 'assignment' | 'session' | 'holiday' | 'event';
  courseTitle?: string;
  color?: string;
}

const TYPE_CONFIG = {
  assignment: { icon: BookOpen, color: 'var(--accent)',              label: 'Assignment' },
  session:    { icon: Video,    color: 'var(--subject-language-fg)', label: 'Live Session' },
  holiday:    { icon: Flag,     color: 'var(--sem-success-text)',    label: 'Holiday' },
  event:      { icon: Calendar, color: 'var(--accent-secondary)',    label: 'Event' },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS   = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function generateDemoEvents(year: number, month: number): CalendarEvent[] {
  const pad = (n: number) => String(n).padStart(2, '0');
  const d = (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;
  return [
    { id: '1', title: 'AP English Essay Due',       date: d(5),  type: 'assignment', courseTitle: 'AP English Literature', time: '23:59' },
    { id: '2', title: 'Algebra II Exam',            date: d(10), type: 'assignment', courseTitle: 'Algebra II',            time: '10:00' },
    { id: '3', title: 'History Study Session',      date: d(12), type: 'session',    courseTitle: 'AP US History',         time: '16:00' },
    { id: '4', title: 'College Application Workshop',date: d(15),type: 'event' },
    { id: '5', title: 'Reading Journal Due',        date: d(18), type: 'assignment', courseTitle: 'AP English Literature', time: '23:59' },
    { id: '6', title: 'Math Live Review',           date: d(20), type: 'session',    courseTitle: 'Algebra II',            time: '15:30' },
    { id: '7', title: 'Quarter Break',              date: d(25), type: 'holiday' },
  ];
}

interface AddEventForm {
  title: string;
  date: string;
  time: string;
  type: CalendarEvent['type'];
  courseTitle: string;
}

const EMPTY_FORM: AddEventForm = { title: '', date: '', time: '', type: 'event', courseTitle: '' };

export default function CalendarPage() {
  const now      = new Date();
  const [year, setYear]       = useState(now.getFullYear());
  const [month, setMonth]     = useState(now.getMonth());
  const [events, setEvents]   = useState<CalendarEvent[]>([]);
  const [selected, setSelected] = useState<string>(now.toISOString().split('T')[0]);
  const [view, setView]       = useState<'month' | 'week'>('month');
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showModal, setShowModal]   = useState(false);
  const [form, setForm]             = useState<AddEventForm>(EMPTY_FORM);
  const [saving, setSaving]         = useState(false);
  const [saveError, setSaveError]   = useState<string | null>(null);
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'calendar' });
  }, []);

  useEffect(() => {
    setFetchError(null);
    fetch(`/api/calendar?year=${year}&month=${month + 1}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => setEvents(d?.data?.events ?? generateDemoEvents(year, month)))
      .catch(() => {
        setFetchError('Could not load calendar events. Showing sample data.');
        setEvents(generateDemoEvents(year, month));
      });
  }, [year, month]);

  useEffect(() => {
    if (!showModal) return;
    setTimeout(() => titleRef.current?.focus(), 50);
    function onKeyDown(e: KeyboardEvent) { if (e.key === 'Escape') setShowModal(false); }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [showModal]);

  async function handleAddEvent(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title || !form.date) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/calendar', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          title:       form.title,
          date:        form.date,
          time:        form.time || undefined,
          type:        form.type,
          courseTitle: form.courseTitle || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) { setSaveError(data?.error ?? `Failed to create event (${res.status}).`); return; }
      const newEvent: CalendarEvent = data?.data?.event ?? {
        id: `local-${Date.now()}`, title: form.title, date: form.date,
        time: form.time || undefined, type: form.type,
        courseTitle: form.courseTitle || undefined,
      };
      setEvents(prev => [...prev, newEvent]);
      setSelected(form.date);
      setShowModal(false);
      setForm(EMPTY_FORM);
      trackClient('calendar.event.create', { type: form.type });
    } catch {
      setSaveError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  function prevMonth() { if (month === 0) { setYear(y => y - 1); setMonth(11); } else setMonth(m => m - 1); }
  function nextMonth() { if (month === 11) { setYear(y => y + 1); setMonth(0); } else setMonth(m => m + 1); }

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const pad = (n: number) => String(n).padStart(2, '0');
  const dateStr = (day: number) => `${year}-${pad(month + 1)}-${pad(day)}`;

  const eventsForDate = (d: string) => events.filter(e => e.date === d);
  const selectedEvents = eventsForDate(selected);

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Calendar className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Calendar
        </h1>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
            {(['month', 'week'] as const).map(v => (
              <button key={v} onClick={() => setView(v)}
                className="px-4 py-1.5 text-sm font-medium capitalize transition-colors"
                style={{ background: view === v ? 'var(--accent)' : 'var(--t-surface)', color: view === v ? 'white' : 'var(--t-text-secondary)' }}>
                {v}
              </button>
            ))}
          </div>
          <button
            onClick={() => { setForm({ ...EMPTY_FORM, date: selected }); setShowModal(true); setSaveError(null); }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium"
            style={{ background: 'var(--accent)', color: 'white' }}>
            <Plus className="w-4 h-4" /> Event
          </button>
        </div>
      </div>

      {fetchError && <Alert variant="warning" onDismiss={() => setFetchError(null)}>{fetchError}</Alert>}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Calendar grid */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <button onClick={prevMonth} className="p-1.5 rounded-lg" style={{ color: 'var(--t-text-secondary)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}><ChevronLeft className="w-5 h-5" /></button>
                <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>{MONTHS[month]} {year}</h2>
                <button onClick={nextMonth} className="p-1.5 rounded-lg" style={{ color: 'var(--t-text-secondary)' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
                  onMouseLeave={e => (e.currentTarget.style.background = '')}><ChevronRight className="w-5 h-5" /></button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="grid grid-cols-7">
                {WEEKDAYS.map(d => (
                  <div key={d} className="text-center text-xs font-semibold py-2" style={{ color: 'var(--t-text-muted)' }}>{d}</div>
                ))}
                {Array.from({ length: firstDay }).map((_, i) => <div key={`empty-${i}`} />)}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day    = i + 1;
                  const ds     = dateStr(day);
                  const dayEvs = eventsForDate(ds);
                  const isToday   = ds === now.toISOString().split('T')[0];
                  const isSelected = ds === selected;
                  return (
                    <button
                      key={day}
                      onClick={() => setSelected(ds)}
                      className="min-h-[64px] p-1 text-left transition-colors relative"
                      style={{
                        border:     '0.5px solid var(--t-border)',
                        background: isSelected ? 'var(--t-accent-light)' : undefined,
                      }}>
                      <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-medium mb-1 ${isToday ? 'text-white' : ''}`}
                        style={{ background: isToday ? 'var(--accent)' : undefined, color: isToday ? 'white' : 'var(--t-text)' }}>
                        {day}
                      </span>
                      <div className="space-y-0.5">
                        {dayEvs.slice(0, 2).map(e => {
                          const cfg = TYPE_CONFIG[e.type];
                          return (
                            <div key={e.id} className="truncate text-[10px] px-1 rounded" style={{ background: `${cfg.color}22`, color: cfg.color }}>
                              {e.title}
                            </div>
                          );
                        })}
                        {dayEvs.length > 2 && <div className="text-[10px] px-1" style={{ color: 'var(--t-text-muted)' }}>+{dayEvs.length - 2} more</div>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Day panel */}
        <div>
          <Card>
            <CardHeader>
              <h2 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
                {new Date(selected + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              </h2>
            </CardHeader>
            <CardContent className="p-3 space-y-2">
              {selectedEvents.length === 0 ? (
                <p className="text-sm text-center py-6" style={{ color: 'var(--t-text-muted)' }}>No events</p>
              ) : selectedEvents.map(e => {
                const cfg  = TYPE_CONFIG[e.type];
                const Icon = cfg.icon;
                return (
                  <div key={e.id} className="flex items-start gap-3 p-3 rounded-xl" style={{ background: 'var(--t-surface-alt)', border: `1px solid var(--t-border)` }}>
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${cfg.color}22` }}>
                      <Icon className="w-4 h-4" style={{ color: cfg.color }} />
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{e.title}</p>
                      {e.courseTitle && <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{e.courseTitle}</p>}
                      {e.time && <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>{e.time}</p>}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Upcoming */}
          <Card className="mt-4">
            <CardHeader><h2 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>Upcoming</h2></CardHeader>
            <CardContent className="p-3 space-y-2">
              {events.filter(e => e.date >= new Date().toISOString().split('T')[0]).slice(0, 5).map(e => {
                const cfg  = TYPE_CONFIG[e.type];
                const Icon = cfg.icon;
                return (
                  <div key={e.id} className="flex items-center gap-3" onClick={() => setSelected(e.date)} style={{ cursor: 'pointer' }}>
                    <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: cfg.color }} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate" style={{ color: 'var(--t-text)' }}>{e.title}</p>
                      <p className="text-[11px]" style={{ color: 'var(--t-text-muted)' }}>
                        {new Date(e.date + 'T12:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        {e.time ? ` · ${e.time}` : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Add Event Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.5)' }}
          onClick={e => { if (e.target === e.currentTarget) setShowModal(false); }}
          role="dialog" aria-modal="true" aria-labelledby="add-event-title"
        >
          <div className="w-full max-w-md rounded-xl shadow-xl p-6 space-y-4" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
            <div className="flex items-center justify-between">
              <h2 id="add-event-title" className="font-semibold" style={{ color: 'var(--t-text)' }}>Add Event</h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg" style={{ color: 'var(--t-text-muted)' }} aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            </div>
            {saveError && <Alert variant="danger" onDismiss={() => setSaveError(null)}>{saveError}</Alert>}
            <form onSubmit={handleAddEvent} className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Title *</label>
                <input
                  ref={titleRef}
                  required
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  placeholder="Event title"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Date *</label>
                  <input
                    required
                    type="date"
                    value={form.date}
                    onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Time</label>
                  <input
                    type="time"
                    value={form.time}
                    onChange={e => setForm(f => ({ ...f, time: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Type</label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value as CalendarEvent['type'] }))}
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                >
                  {(Object.keys(TYPE_CONFIG) as CalendarEvent['type'][]).map(t => (
                    <option key={t} value={t}>{TYPE_CONFIG[t].label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Course (optional)</label>
                <input
                  value={form.courseTitle}
                  onChange={e => setForm(f => ({ ...f, courseTitle: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg text-sm"
                  style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  placeholder="e.g. Algebra II"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm rounded-lg"
                  style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-4 py-2 text-sm text-white rounded-lg disabled:opacity-60"
                  style={{ background: 'var(--accent)' }}
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  {saving ? 'Saving…' : 'Add Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
