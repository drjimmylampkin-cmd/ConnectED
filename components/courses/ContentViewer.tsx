'use client';

import { useState, useMemo } from 'react';
import DOMPurify from 'dompurify';
import { FileText, Video, Music, File, Link2, CheckCircle, Clock } from 'lucide-react';
import type { ContentItem } from '@/lib/data/courses';

// Allowed YouTube embed origins — validated with URL parsing, not string includes
const YOUTUBE_HOSTNAMES = new Set(['www.youtube.com', 'youtube.com', 'youtu.be', 'www.youtu.be']);

function buildYouTubeEmbedUrl(raw: string): string | null {
  try {
    const u = new URL(raw);
    if (!YOUTUBE_HOSTNAMES.has(u.hostname)) return null;
    // youtu.be/<id> short links
    if (u.hostname === 'youtu.be' || u.hostname === 'www.youtu.be') {
      const id = u.pathname.slice(1);
      if (!id) return null;
      return `https://www.youtube.com/embed/${id}`;
    }
    // youtube.com/watch?v=<id>
    const id = u.searchParams.get('v');
    if (id) return `https://www.youtube.com/embed/${id}`;
    // Already an embed URL — return as-is if path starts with /embed/
    if (u.pathname.startsWith('/embed/')) return `https://www.youtube.com${u.pathname}`;
    return null;
  } catch {
    return null;
  }
}

const TYPE_ICON: Record<ContentItem['type'], React.ElementType> = {
  PAGE:       FileText,
  VIDEO:      Video,
  AUDIO:      Music,
  FILE:       File,
  LINK:       Link2,
  SCORM:      FileText,
  H5P:        FileText,
  QUIZ_EMBED: FileText,
};

function formatDuration(secs: number): string {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface Props {
  items: ContentItem[];
  completedIds?: Set<string>;
  onComplete?: (id: string) => void;
}

export function ContentViewer({ items, completedIds = new Set(), onComplete }: Props) {
  const [selected, setSelected] = useState<ContentItem | null>(items[0] ?? null);

  if (!items.length) {
    return (
      <div className="text-center py-12 text-sm" style={{ color: 'var(--t-text-secondary)' }}>
        No content published yet.
      </div>
    );
  }

  return (
    <div className="flex gap-4 min-h-0 h-full">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 flex flex-col gap-0.5" aria-label="Content items">
        {items.map(item => {
          const Icon      = TYPE_ICON[item.type] ?? FileText;
          const done      = completedIds.has(item.id);
          const isCurrent = selected?.id === item.id;

          return (
            <button
              key={item.id}
              onClick={() => setSelected(item)}
              className="flex items-start gap-2.5 px-3 py-2.5 rounded-lg text-left text-sm transition-colors w-full"
              style={{
                background: isCurrent ? 'var(--t-sidebar-active)' : undefined,
                color:      isCurrent ? 'var(--t-text)' : 'var(--t-text-secondary)',
              }}
              onMouseEnter={e => { if (!isCurrent) e.currentTarget.style.background = 'var(--t-sidebar-hover)'; }}
              onMouseLeave={e => { if (!isCurrent) e.currentTarget.style.background = ''; }}
              aria-current={isCurrent ? 'true' : undefined}
            >
              {done
                ? <CheckCircle className="w-4 h-4 mt-0.5 shrink-0" style={{ color: 'var(--sem-success-text)' }} aria-label="Completed" />
                : <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />}
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{item.title}</div>
                {item.duration && (
                  <div className="flex items-center gap-1 text-[11px] mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {formatDuration(item.duration)}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </aside>

      {/* Main content area */}
      <div className="flex-1 min-w-0 rounded-xl overflow-auto" style={{ background: 'var(--t-surface)', border: '1px solid var(--t-border)' }}>
        {selected && <ContentPane item={selected} onComplete={onComplete} />}
      </div>
    </div>
  );
}

function ContentPane({ item, onComplete }: { item: ContentItem; onComplete?: (id: string) => void }) {
  // DOMPurify sanitization — memoised so it only re-runs when body changes
  const safeHtml = useMemo(
    () => (item.body ? DOMPurify.sanitize(item.body) : ''),
    [item.body],
  );

  const embedUrl = useMemo(
    () => (item.url ? buildYouTubeEmbedUrl(item.url) : null),
    [item.url],
  );

  return (
    <div className="p-6 h-full flex flex-col">
      <div className="flex items-start justify-between gap-4 mb-4">
        <h2 className="text-lg font-semibold" style={{ color: 'var(--t-text)' }}>{item.title}</h2>
        {onComplete && (
          <button
            onClick={() => onComplete(item.id)}
            className="px-3 py-1.5 rounded-lg text-xs font-medium text-white shrink-0"
            style={{ background: 'var(--sem-success-text)' }}
          >
            Mark complete
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto">
        {item.type === 'PAGE' && item.body && (
          <div
            className="prose prose-sm max-w-none"
            style={{ color: 'var(--t-text)' }}
            dangerouslySetInnerHTML={{ __html: safeHtml }}
          />
        )}
        {item.type === 'VIDEO' && item.url && (
          <div className="aspect-video rounded-xl overflow-hidden bg-black">
            {embedUrl ? (
              <iframe
                src={embedUrl}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                sandbox="allow-scripts allow-same-origin allow-presentation allow-fullscreen"
                allowFullScreen
                title={item.title}
              />
            ) : (
              <video src={item.url} controls className="w-full h-full" aria-label={item.title} />
            )}
          </div>
        )}
        {item.type === 'FILE' && item.url && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <File className="w-16 h-16" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />
            <p className="text-sm" style={{ color: 'var(--t-text)' }}>{item.title}</p>
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-lg text-white text-sm"
              style={{ background: 'var(--accent)' }}
            >
              Download / View
            </a>
          </div>
        )}
        {item.type === 'LINK' && item.url && (
          <div className="flex flex-col items-center justify-center py-16 gap-4">
            <Link2 className="w-16 h-16" style={{ color: 'var(--t-text-secondary)' }} aria-hidden="true" />
            <a
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm underline"
              style={{ color: 'var(--accent)' }}
            >
              {item.url}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
