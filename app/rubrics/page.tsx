'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  LayoutGrid, Plus, Search, Trash2, Copy, Eye,
  FileText, Loader2, BookOpen,
} from 'lucide-react';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Alert } from '@/components/ui/Alert';
import { trackClient } from '@/lib/analytics/track';

interface RubricSummary {
  id: string;
  title: string;
  description: string | null;
  type: string;
  educationLevel: string;
  scoringType: string;
  maxScore: number;
  isTemplate: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  criteria?: { id: string }[];
  levels?:   { id: string }[];
}

const TYPE_LABELS: Record<string, string> = {
  analytic:     'Analytic',
  holistic:     'Holistic',
  single_point: 'Single-Point',
};

export default function RubricsPage() {
  const [rubrics, setRubrics]   = useState<RubricSummary[]>([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');
  const [filter, setFilter]     = useState<'all' | 'mine' | 'template'>('all');
  const [error, setError]       = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'rubrics' });
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams({ limit: '50' });
    if (search)           params.set('search', search);
    if (filter === 'mine')     params.set('mine', 'true');
    if (filter === 'template') params.set('template', 'true');

    fetch(`/api/rubrics?${params}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(d => setRubrics(d?.data?.rubrics ?? []))
      .catch(() => setError('Failed to load rubrics.'))
      .finally(() => setLoading(false));
  }, [search, filter]);

  async function deleteRubric(id: string, title: string) {
    if (!confirm(`Delete "${title}"? This cannot be undone.`)) return;
    setDeleting(id);
    try {
      const res = await fetch(`/api/rubrics/${id}`, { method: 'DELETE' });
      if (res.ok || res.status === 204) {
        setRubrics(prev => prev.filter(r => r.id !== id));
        trackClient('rubric.delete', { rubricId: id });
      } else {
        setError('Failed to delete rubric.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setDeleting(null);
    }
  }

  async function duplicateRubric(rubric: RubricSummary) {
    const res = await fetch(`/api/rubrics/${rubric.id}`).then(r => r.ok ? r.json() : null);
    if (!res?.data) { setError('Could not load rubric to duplicate.'); return; }

    const full = res.data;
    const body = {
      title:          `${rubric.title} (Copy)`,
      description:    rubric.description,
      type:           rubric.type,
      educationLevel: rubric.educationLevel,
      scoringType:    rubric.scoringType,
      isTemplate:     false,
      criteria:       full.criteria?.map((c: { title: string; description: string | null; weight: number }) => ({ title: c.title, description: c.description, weight: c.weight })),
      levels:         full.levels?.map((l: { label: string; points: number }) => ({ label: l.label, points: l.points })),
    };

    const created = await fetch('/api/rubrics', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.ok ? r.json() : null);

    if (created?.data) {
      setRubrics(prev => [created.data, ...prev]);
      trackClient('rubric.duplicate', { sourceId: rubric.id });
    } else {
      setError('Failed to duplicate rubric.');
    }
  }

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <LayoutGrid className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          Rubrics
        </h1>
        <Link
          href="/rubrics/new"
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors"
          style={{ background: 'var(--accent)' }}
        >
          <Plus className="w-4 h-4" /> New Rubric
        </Link>
      </div>

      {error && <Alert variant="danger" onDismiss={() => setError(null)}>{error}</Alert>}

      {/* Filter + Search bar */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none" style={{ color: 'var(--t-text-muted)' }} />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search rubrics…"
            className="w-full pl-8 pr-3 py-2 rounded-lg text-sm"
            style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
          />
        </div>
        <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
          {(['all', 'mine', 'template'] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className="px-3 py-1.5 text-sm capitalize transition-colors"
              style={{ background: filter === f ? 'var(--accent)' : 'var(--t-surface)', color: filter === f ? 'white' : 'var(--t-text-secondary)' }}
            >
              {f === 'all' ? 'All' : f === 'mine' ? 'Mine' : 'Templates'}
            </button>
          ))}
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Total Rubrics',   value: rubrics.length },
          { label: 'Templates',       value: rubrics.filter(r => r.isTemplate).length },
          { label: 'Published',       value: rubrics.filter(r => r.isPublished).length },
        ].map(stat => (
          <Card key={stat.label}>
            <CardContent className="py-3 flex items-center gap-3">
              <FileText className="w-5 h-5" style={{ color: 'var(--accent)' }} />
              <div>
                <p className="text-lg font-bold" style={{ color: 'var(--t-text)' }}>{stat.value}</p>
                <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{stat.label}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Rubric cards */}
      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
        </div>
      ) : rubrics.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center rounded-2xl" style={{ border: '2px dashed var(--t-border)' }}>
          <LayoutGrid className="w-10 h-10 mb-3" style={{ color: 'var(--t-text-muted)' }} />
          <p className="font-semibold mb-1" style={{ color: 'var(--t-text)' }}>No rubrics yet</p>
          <p className="text-sm mb-4" style={{ color: 'var(--t-text-muted)' }}>Create your first rubric to get started.</p>
          <Link href="/rubrics/new" className="px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: 'var(--accent)' }}>
            Create Rubric
          </Link>
        </div>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="font-semibold" style={{ color: 'var(--t-text)' }}>
              {rubrics.length} {rubrics.length === 1 ? 'rubric' : 'rubrics'}
            </h2>
          </CardHeader>
          <CardContent className="p-0">
            {rubrics.map((r, i) => (
              <div
                key={r.id}
                className="flex items-center gap-4 px-5 py-4"
                style={{ borderBottom: i < rubrics.length - 1 ? '1px solid var(--t-border)' : undefined }}
              >
                {/* Icon */}
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'var(--t-accent-light)' }}>
                  <BookOpen className="w-5 h-5" style={{ color: 'var(--accent)' }} />
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link href={`/rubrics/${r.id}`} className="text-sm font-semibold hover:underline truncate" style={{ color: 'var(--t-text)' }}>
                      {r.title}
                    </Link>
                    <Badge variant={r.isPublished ? 'success' : 'warning'}>
                      {r.isPublished ? 'published' : 'draft'}
                    </Badge>
                    {r.isTemplate && <Badge variant="info">template</Badge>}
                    <Badge variant="default">{TYPE_LABELS[r.type] ?? r.type}</Badge>
                  </div>
                  <p className="text-xs mt-0.5 truncate" style={{ color: 'var(--t-text-muted)' }}>
                    {r.educationLevel} · {r.maxScore} pts max
                    {r.criteria?.length ? ` · ${r.criteria.length} criteria` : ''}
                    {r.levels?.length   ? ` × ${r.levels.length} levels` : ''}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    href={`/rubrics/${r.id}`}
                    className="p-2 rounded-lg transition-colors"
                    title="View / Edit"
                    style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => void duplicateRubric(r)}
                    title="Duplicate"
                    className="p-2 rounded-lg transition-colors"
                    style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => void deleteRubric(r.id, r.title)}
                    disabled={deleting === r.id}
                    title="Delete"
                    className="p-2 rounded-lg transition-colors disabled:opacity-50"
                    style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--sem-danger-text)' }}
                  >
                    {deleting === r.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
