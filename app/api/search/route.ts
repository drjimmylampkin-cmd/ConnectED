/** GET /api/search?q=&type= — full-text search across courses, content, users */
import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { ok, handleError } from '@/lib/api/response';
import { COURSES } from '@/lib/data/courses';
import { ANNOUNCEMENTS } from '@/lib/data/announcements';
import { ASSIGNMENTS } from '@/lib/data/assessments';

type SearchType = 'all' | 'courses' | 'assignments' | 'announcements';

function match(text: string, query: string): boolean {
  return text.toLowerCase().includes(query.toLowerCase());
}

function highlight(text: string, query: string): string {
  const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(re, '**$1**');
}

export async function GET(req: NextRequest) {
  return handleError(async () => {
    await requireSession();
    const url   = new URL(req.url);
    const q     = (url.searchParams.get('q') ?? '').trim();
    const type  = (url.searchParams.get('type') ?? 'all') as SearchType;
    const limit = Math.min(parseInt(url.searchParams.get('limit') ?? '20', 10), 50);

    if (q.length < 2) return ok({ results: [], total: 0, query: q });

    const results: Array<{ type: string; id: string; title: string; excerpt: string; url: string }> = [];

    if (type === 'all' || type === 'courses') {
      for (const c of COURSES) {
        if (match(c.title, q) || match(c.description ?? '', q) || match(c.subject, q)) {
          results.push({
            type: 'course', id: c.id,
            title: highlight(c.title, q),
            excerpt: highlight((c.description ?? c.subject).slice(0, 120), q),
            url: `/courses/${c.id}`,
          });
        }
      }
    }

    if (type === 'all' || type === 'assignments') {
      for (const a of ASSIGNMENTS) {
        if (match(a.title, q) || match(a.description ?? '', q)) {
          results.push({
            type: 'assignment', id: a.id,
            title: highlight(a.title, q),
            excerpt: highlight((a.description ?? a.type).slice(0, 120), q),
            url: `/courses/${a.courseId}`,
          });
        }
      }
    }

    if (type === 'all' || type === 'announcements') {
      for (const ann of ANNOUNCEMENTS) {
        if (match(ann.title, q) || match(ann.body, q)) {
          results.push({
            type: 'announcement', id: ann.id,
            title: highlight(ann.title, q),
            excerpt: highlight(ann.body.slice(0, 120), q),
            url: ann.courseId ? `/courses/${ann.courseId}` : '/',
          });
        }
      }
    }

    return ok({ results: results.slice(0, limit), total: results.length, query: q });
  });
}
