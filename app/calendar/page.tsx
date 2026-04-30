'use client';

import { useState, useMemo } from 'react';
import {
  ChevronLeft, ChevronRight, BookOpen, Video, ClipboardList,
  Calendar as CalIcon, Clock, Plus,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { mockData } from '@/lib/data/generators';

type ViewMode = 'month' | 'week';

type EventType = 'assignment' | 'session' | 'attendance' | 'holiday';

interface CalEvent {
  id: string;
  title: string;
  date: string;        // YYYY-MM-DD
  time?: string;       // HH:MM
  type: EventType;
  courseColor?: string;
  label?: string;
}

const TYPE_CONFIG: Record<EventType, { bg: string; text: string; icon: React.ReactNode }> = {
  assignment: { bg: '#003087',  text: '#fff', icon: <BookOpen   className="w-3 h-3" /> },
  session:    { bg: '#1a7a4a',  text: '#fff', icon: <Video      className="w-3 h-3" /> },
  attendance: { bg: '#F5A800',  text: '#000', icon: <ClipboardList className="w-3 h-3" /> },
  holiday:    { bg: '#7c3aed',  text: '#fff', icon: <CalIcon    className="w-3 h-3" /> },
};

function isoToDateParts(iso: string): { year: number; month: number; day: number } {
  const [year, month, day] = iso.split('-').map(Number);
  return { year, month, day };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number): number {
  return new Date(year, month - 1, 1).getDay();
}

function padIso(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addMonths(year: number, month: number, delta: number): { year: number; month: number } {
  let m = month + delta;
  let y = year;
  while (m > 12) { m -= 12; y++; }
  while (m < 1)  { m += 12; y--; }
  return { year: y, month: m };
}

function getWeekDates(anchor: string): string[] {
  const d = new Date(anchor + 'T12:00:00');
  const sunday = new Date(d);
  sunday.setDate(d.getDate() - d.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const dd = new Date(sunday);
    dd.setDate(sunday.getDate() + i);
    return dd.toISOString().slice(0, 10);
  });
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function buildEvents(): CalEvent[] {
  const events: CalEvent[] = [];
  const today = new Date().toISOString().slice(0, 10);

  // Assignments
  mockData.assignments.forEach((a, i) => {
    if (a.dueDate) {
      events.push({
        id: `asgn-${a.id}`,
        title: a.title,
        date: a.dueDate,
        type: 'assignment',
        courseColor: mockData.courses.find(c => c.id === a.courseId)?.color,
        label: `Due: ${a.courseName}`,
      });
    }
  });

  // Live sessions
  mockData.liveSessions.forEach(s => {
    const d = new Date(s.startTime);
    events.push({
      id: `sess-${s.id}`,
      title: s.title,
      date: d.toISOString().slice(0, 10),
      time: d.toTimeString().slice(0, 5),
      type: 'session',
      label: s.courseName,
    });
  });

  // Holidays / school events
  const baseYear = new Date().getFullYear();
  const holidays: Array<{ date: string; title: string }> = [
    { date: `${baseYear}-04-22`, title: 'NWEA MAP Testing Begins' },
    { date: `${baseYear}-05-03`, title: 'NWEA MAP Testing Ends' },
    { date: `${baseYear}-05-26`, title: 'Memorial Day — No School' },
    { date: `${baseYear}-06-06`, title: 'Last Day of School' },
  ];
  holidays.forEach(h => events.push({ id: `hol-${h.date}`, title: h.title, date: h.date, type: 'holiday' }));

  return events;
}

export default function CalendarPage() {
  const today = new Date().toISOString().slice(0, 10);
  const { year: todayYear, month: todayMonth } = isoToDateParts(today);

  const [viewMode, setViewMode] = useState<ViewMode>('month');
  const [currentYear, setCurrentYear] = useState(todayYear);
  const [currentMonth, setCurrentMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState(today);
  const [weekAnchor, setWeekAnchor] = useState(today);

  const allEvents = useMemo(buildEvents, []);

  function eventsOn(date: string) {
    return allEvents.filter(e => e.date === date);
  }

  function navigateMonth(delta: number) {
    const { year, month } = addMonths(currentYear, currentMonth, delta);
    setCurrentYear(year);
    setCurrentMonth(month);
  }

  function navigateWeek(delta: number) {
    const d = new Date(weekAnchor + 'T12:00:00');
    d.setDate(d.getDate() + delta * 7);
    setWeekAnchor(d.toISOString().slice(0, 10));
  }

  // Build month grid
  const daysInMonth = getDaysInMonth(currentYear, currentMonth);
  const firstDow = getFirstDayOfWeek(currentYear, currentMonth);
  const monthCells: Array<string | null> = [
    ...Array(firstDow).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => padIso(currentYear, currentMonth, i + 1)),
  ];
  // Pad to full rows
  while (monthCells.length % 7 !== 0) monthCells.push(null);

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);
  const selectedEvents = eventsOn(selectedDate);

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <CalIcon className="w-6 h-6" style={{ color: 'var(--accent)' }} />
            Calendar
          </h1>
          <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
            Assignments, sessions &amp; school events
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex rounded-lg overflow-hidden border" style={{ borderColor: 'var(--t-border)' }}>
            {(['month', 'week'] as ViewMode[]).map(v => (
              <button key={v} onClick={() => setViewMode(v)}
                className="px-3 py-1.5 text-sm font-medium capitalize"
                style={{
                  background: viewMode === v ? 'var(--accent)' : 'var(--t-card-bg)',
                  color: viewMode === v ? '#fff' : 'var(--t-text)',
                }}>
                {v}
              </button>
            ))}
          </div>
          <button className="p-1.5 rounded-lg border" style={{ borderColor: 'var(--t-border)', color: 'var(--accent)' }}>
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nav row */}
      <div className="flex items-center justify-between">
        <button onClick={() => viewMode === 'month' ? navigateMonth(-1) : navigateWeek(-1)}
          className="p-1.5 rounded-lg border" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>
          <ChevronLeft className="w-5 h-5" />
        </button>

        <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>
          {viewMode === 'month'
            ? `${MONTH_NAMES[currentMonth - 1]} ${currentYear}`
            : `${new Date(weekDates[0] + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${new Date(weekDates[6] + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
        </h2>

        <button onClick={() => viewMode === 'month' ? navigateMonth(1) : navigateWeek(1)}
          className="p-1.5 rounded-lg border" style={{ borderColor: 'var(--t-border)', color: 'var(--t-text)' }}>
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main grid */}
        <div className="lg:col-span-2">
          {viewMode === 'month' ? (
            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--t-border)' }}>
              {/* Weekday headers */}
              <div className="grid grid-cols-7" style={{ background: 'var(--accent)' }}>
                {WEEKDAY_SHORT.map(d => (
                  <div key={d} className="py-2 text-center text-xs font-semibold text-white">{d}</div>
                ))}
              </div>

              {/* Day cells */}
              <div className="grid grid-cols-7" style={{ background: 'var(--t-card-bg)' }}>
                {monthCells.map((dateStr, idx) => {
                  if (!dateStr) return <div key={idx} className="h-20 border-b border-r" style={{ borderColor: 'var(--t-border)', opacity: 0.3 }} />;
                  const cellEvents = eventsOn(dateStr);
                  const isToday = dateStr === today;
                  const isSelected = dateStr === selectedDate;
                  const { day } = isoToDateParts(dateStr);
                  return (
                    <div
                      key={dateStr}
                      onClick={() => setSelectedDate(dateStr)}
                      className="h-20 p-1 border-b border-r cursor-pointer transition-colors hover:opacity-80"
                      style={{
                        borderColor: 'var(--t-border)',
                        background: isSelected ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent',
                      }}
                    >
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium mb-0.5 ${isToday ? 'text-white' : ''}`}
                        style={{ background: isToday ? 'var(--accent)' : 'transparent', color: isToday ? '#fff' : 'var(--t-text)' }}>
                        {day}
                      </div>
                      <div className="space-y-0.5">
                        {cellEvents.slice(0, 2).map(e => (
                          <div key={e.id} className="flex items-center gap-0.5 px-1 rounded text-xs truncate"
                            style={{ background: TYPE_CONFIG[e.type].bg, color: TYPE_CONFIG[e.type].text }}>
                            {TYPE_CONFIG[e.type].icon}
                            <span className="truncate">{e.title}</span>
                          </div>
                        ))}
                        {cellEvents.length > 2 && (
                          <div className="text-xs pl-1" style={{ color: 'var(--t-text-secondary)' }}>
                            +{cellEvents.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* Week view */
            <div className="rounded-xl overflow-hidden border" style={{ borderColor: 'var(--t-border)' }}>
              <div className="grid grid-cols-7" style={{ background: 'var(--accent)' }}>
                {weekDates.map(d => {
                  const { day, month } = isoToDateParts(d);
                  const dow = new Date(d + 'T12:00').getDay();
                  return (
                    <div key={d} className="py-2 text-center cursor-pointer" onClick={() => setSelectedDate(d)}>
                      <p className="text-xs text-white opacity-80">{WEEKDAY_SHORT[dow]}</p>
                      <p className={`text-sm font-bold text-white ${d === today ? 'underline' : ''}`}>{day}</p>
                    </div>
                  );
                })}
              </div>
              <div className="grid grid-cols-7" style={{ background: 'var(--t-card-bg)', minHeight: 300 }}>
                {weekDates.map(d => {
                  const dayEvents = eventsOn(d);
                  const isSelected = d === selectedDate;
                  return (
                    <div key={d}
                      onClick={() => setSelectedDate(d)}
                      className="p-1 border-r cursor-pointer"
                      style={{
                        borderColor: 'var(--t-border)',
                        background: isSelected ? 'color-mix(in srgb, var(--accent) 10%, transparent)' : 'transparent',
                      }}>
                      <div className="space-y-1 mt-1">
                        {dayEvents.map(e => (
                          <div key={e.id} className="px-1.5 py-0.5 rounded text-xs truncate"
                            style={{ background: TYPE_CONFIG[e.type].bg, color: TYPE_CONFIG[e.type].text }}>
                            {e.time && <span className="opacity-80 mr-1">{e.time}</span>}
                            {e.title}
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Day detail panel */}
        <div className="space-y-3">
          <h3 className="font-semibold text-sm" style={{ color: 'var(--t-text)' }}>
            {new Date(selectedDate + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </h3>

          {selectedEvents.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>No events</p>
          ) : (
            selectedEvents.map(e => (
              <Card key={e.id}>
                <CardContent>
                  <div className="flex items-start gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ background: TYPE_CONFIG[e.type].bg }}>
                      <span style={{ color: TYPE_CONFIG[e.type].text }}>{TYPE_CONFIG[e.type].icon}</span>
                    </div>
                    <div>
                      <p className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{e.title}</p>
                      {e.label && <p className="text-xs" style={{ color: 'var(--t-text-secondary)' }}>{e.label}</p>}
                      {e.time && (
                        <p className="flex items-center gap-1 text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                          <Clock className="w-3 h-3" />{e.time}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}

          {/* Legend */}
          <div className="pt-2 border-t space-y-1.5" style={{ borderColor: 'var(--t-border)' }}>
            {(Object.entries(TYPE_CONFIG) as [EventType, typeof TYPE_CONFIG[EventType]][]).map(([type, cfg]) => (
              <div key={type} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded" style={{ background: cfg.bg }} />
                <span className="text-xs capitalize" style={{ color: 'var(--t-text-secondary)' }}>{type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
