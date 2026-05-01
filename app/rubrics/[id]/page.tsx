'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChevronLeft, Save, Loader2, Eye, Edit3, Sparkles,
  AlertCircle, Check, BookOpen, LayoutGrid, RefreshCw,
} from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { DescriptorMatrix } from '@/components/rubrics/DescriptorMatrix';
import { RubricPreview } from '@/components/rubrics/RubricPreview';
import { trackClient } from '@/lib/analytics/track';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Criterion {
  id: string;
  title: string;
  description: string | null;
  weight: number;
  order: number;
}

interface Level {
  id: string;
  label: string;
  points: number;
  order: number;
}

interface Descriptor {
  criterionId: string;
  levelId: string;
  text: string;
}

interface RubricData {
  id: string;
  title: string;
  description: string | null;
  type: string;
  educationLevel: string;
  scoringType: string;
  maxScore: number;
  isTemplate: boolean;
  isPublished: boolean;
  assignmentId: string | null;
  criteria: Criterion[];
  levels: Level[];
  descriptors: Descriptor[];
  createdAt: string;
  updatedAt: string;
}

type Tab = 'edit' | 'preview';

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function RubricDetailPage() {
  const { id }  = useParams<{ id: string }>();
  const router  = useRouter();

  const [rubric,      setRubric]      = useState<RubricData | null>(null);
  const [loading,     setLoading]     = useState(true);
  const [fetchError,  setFetchError]  = useState<string | null>(null);

  // Editable state (metadata)
  const [title,       setTitle]       = useState('');
  const [description, setDescription] = useState('');
  const [isPublished, setIsPublished] = useState(false);

  // Descriptor state (separate from rubric to avoid refetch on every keystroke)
  const [descriptors, setDescriptors] = useState<Record<string, string>>({});
  const [issues,      setIssues]      = useState<Record<string, 'vague' | 'duplicate' | 'too_short' | 'inconsistent_scale'>>({});

  // UI state
  const [tab,         setTab]         = useState<Tab>('edit');
  const [saving,      setSaving]      = useState(false);
  const [saveError,   setSaveError]   = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [aiLoading,   setAiLoading]   = useState<string | null>(null);
  const [detecting,   setDetecting]   = useState(false);
  const [dirty,       setDirty]       = useState(false); // unsaved descriptor changes

  // Autosave
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ─── Fetch ──────────────────────────────────────────────────────────────────

  const loadRubric = useCallback(async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const res  = await fetch(`/api/rubrics/${id}`);
      const json = res.ok ? await res.json() : null;
      const data: RubricData | undefined = json?.data;
      if (!data) { setFetchError('Rubric not found.'); return; }

      setRubric(data);
      setTitle(data.title);
      setDescription(data.description ?? '');
      setIsPublished(data.isPublished);

      const map: Record<string, string> = {};
      for (const d of data.descriptors) {
        map[`${d.criterionId}:${d.levelId}`] = d.text;
      }
      setDescriptors(map);
      setDirty(false);
    } catch {
      setFetchError('Failed to load rubric. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadRubric();
    trackClient('page.view', { page: 'rubric_detail', rubricId: id });
  }, [loadRubric, id]);

  // ─── Autosave ───────────────────────────────────────────────────────────────

  function scheduleAutosave(next: Record<string, string>) {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => void saveDescriptors(next), 3000);
  }

  async function saveDescriptors(cells: Record<string, string>) {
    const res = await fetch(`/api/rubrics/${id}/descriptors`, {
      method:  'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ cells }),
    });
    if (res.ok) {
      setDirty(false);
    }
  }

  // ─── Handlers ───────────────────────────────────────────────────────────────

  function handleDescriptorUpdate(key: string, text: string) {
    setDescriptors(prev => {
      const next = { ...prev, [key]: text };
      setDirty(true);
      scheduleAutosave(next);
      return next;
    });
  }

  async function handleSaveMetadata() {
    if (!rubric) return;
    setSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    try {
      const res = await fetch(`/api/rubrics/${id}`, {
        method:  'PUT',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ title, description: description || null, isPublished }),
      });
      if (!res.ok) { setSaveError('Failed to save changes.'); return; }
      const json = await res.json().catch(() => null);
      if (json?.data) setRubric(json.data);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      trackClient('rubric.update', { rubricId: id });
    } catch {
      setSaveError('Network error. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveNow() {
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    await saveDescriptors(descriptors);
    void handleSaveMetadata();
  }

  async function handleAIFill(criterionId: string) {
    if (!rubric) return;
    setAiLoading(criterionId);
    try {
      const criterion = rubric.criteria.find(c => c.id === criterionId);
      const res = await fetch(`/api/rubrics/${id}/ai-suggest`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          action:      'generate_descriptors',
          criterionId,
          criterionTitle: criterion?.title,
          levels:      rubric.levels.map(l => ({ id: l.id, label: l.label, points: l.points })),
          type:        rubric.type,
          educationLevel: rubric.educationLevel,
        }),
      });
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (json?.data?.descriptors) {
        const patch: Record<string, string> = {};
        for (const d of json.data.descriptors as { levelId: string; text: string }[]) {
          patch[`${criterionId}:${d.levelId}`] = d.text;
        }
        setDescriptors(prev => {
          const next = { ...prev, ...patch };
          setDirty(true);
          scheduleAutosave(next);
          return next;
        });
        trackClient('rubric.ai_fill', { rubricId: id, criterionId });
      }
    } finally {
      setAiLoading(null);
    }
  }

  async function handleDetectIssues() {
    if (!rubric) return;
    setDetecting(true);
    try {
      const res = await fetch(`/api/rubrics/${id}/ai-suggest`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({
          action:      'detect_issues',
          descriptors,
          criteria:    rubric.criteria,
          levels:      rubric.levels,
        }),
      });
      const json = res.ok ? await res.json().catch(() => null) : null;
      if (json?.data?.issues) {
        const map: Record<string, 'vague' | 'duplicate' | 'too_short' | 'inconsistent_scale'> = {};
        for (const issue of json.data.issues as { key: string; type: string }[]) {
          map[issue.key] = issue.type as 'vague';
        }
        setIssues(map);
        trackClient('rubric.detect_issues', { rubricId: id });
      }
    } finally {
      setDetecting(false);
    }
  }

  // ─── Derived ────────────────────────────────────────────────────────────────

  const filledCount = rubric
    ? rubric.criteria.reduce((n, c) =>
        n + rubric.levels.filter(l => (descriptors[`${c.id}:${l.id}`] ?? '').trim()).length, 0)
    : 0;
  const totalCells = rubric ? rubric.criteria.length * rubric.levels.length : 0;
  const issueCount = Object.keys(issues).length;

  const metadataDirty =
    rubric &&
    (title !== rubric.title ||
     description !== (rubric.description ?? '') ||
     isPublished !== rubric.isPublished);

  const previewDescriptorMap: Record<string, string> = descriptors;

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-6 h-6 animate-spin" style={{ color: 'var(--accent)' }} />
      </div>
    );
  }

  if (fetchError || !rubric) {
    return (
      <div className="p-6 max-w-2xl mx-auto space-y-4">
        <Alert variant="danger">{fetchError ?? 'Rubric not found.'}</Alert>
        <Link href="/rubrics" className="text-sm hover:underline" style={{ color: 'var(--accent)' }}>
          ← Back to Rubrics
        </Link>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-5">

      {/* ── Breadcrumb / Header ── */}
      <div className="flex items-start justify-between flex-wrap gap-3">
        <div className="flex flex-col gap-1">
          <Link
            href="/rubrics"
            className="flex items-center gap-1 text-xs font-medium hover:underline"
            style={{ color: 'var(--t-text-muted)' }}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <LayoutGrid className="w-3 h-3" /> Rubrics
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <BookOpen className="w-5 h-5" style={{ color: 'var(--accent)' }} />
            <h1 className="text-xl font-bold" style={{ color: 'var(--t-text)' }}>{rubric.title}</h1>
            <Badge variant={rubric.isPublished ? 'success' : 'warning'}>
              {rubric.isPublished ? 'published' : 'draft'}
            </Badge>
            {rubric.isTemplate && <Badge variant="info">template</Badge>}
          </div>
          <p className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
            {rubric.educationLevel} · {rubric.type.replace(/_/g, ' ')} · {rubric.scoringType} scoring · {rubric.maxScore} pts max
          </p>
        </div>

        {/* Save button */}
        <div className="flex items-center gap-2">
          {dirty && (
            <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>Autosaving…</span>
          )}
          <Button
            onClick={() => void handleSaveNow()}
            disabled={saving || (!dirty && !metadataDirty)}
            icon={saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : saveSuccess ? <Check className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />}
          >
            {saveSuccess ? 'Saved' : saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {saveError  && <Alert variant="danger"  onDismiss={() => setSaveError(null)}>{saveError}</Alert>}
      {saveSuccess && <Alert variant="success" onDismiss={() => setSaveSuccess(false)}>Changes saved successfully.</Alert>}

      {/* ── Tabs ── */}
      <div className="flex gap-1 rounded-lg p-1" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', width: 'fit-content' }}>
        {([['edit', Edit3, 'Edit'], ['preview', Eye, 'Preview']] as const).map(([val, Icon, label]) => (
          <button
            key={val}
            onClick={() => setTab(val)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-md text-sm font-medium transition-colors"
            style={{
              background: tab === val ? 'var(--t-surface)' : 'transparent',
              color:      tab === val ? 'var(--t-text)'    : 'var(--t-text-secondary)',
              boxShadow:  tab === val ? '0 1px 3px color-mix(in srgb, var(--t-border) 60%, transparent)' : 'none',
            }}
          >
            <Icon className="w-3.5 h-3.5" /> {label}
          </button>
        ))}
      </div>

      {/* ── Edit Tab ── */}
      {tab === 'edit' && (
        <div className="space-y-5">
          {/* Metadata card */}
          <Card>
            <CardHeader>
              <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>Rubric Details</h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Title</label>
                  <input
                    type="text"
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium mb-1" style={{ color: 'var(--t-text-secondary)' }}>Description</label>
                  <input
                    type="text"
                    value={description}
                    onChange={e => setDescription(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm"
                    style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
                  />
                </div>
              </div>
              <div className="flex items-center gap-5 flex-wrap">
                <label className="flex items-center gap-2 cursor-pointer select-none text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={isPublished}
                    onChange={e => setIsPublished(e.target.checked)}
                    className="rounded"
                  />
                  Published
                </label>
                <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
                  {rubric.criteria.length} criteria × {rubric.levels.length} levels
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Descriptor matrix */}
          <div className="space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>
                  Descriptors
                  <span className="ml-2 text-xs font-normal" style={{ color: filledCount === totalCells ? 'var(--sem-success-text)' : 'var(--t-text-muted)' }}>
                    {filledCount}/{totalCells} filled
                  </span>
                </h2>
              </div>
              <div className="flex items-center gap-2">
                {issueCount > 0 && (
                  <button
                    onClick={() => setIssues({})}
                    className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-lg transition-colors"
                    style={{ background: 'var(--sem-warning-bg)', color: 'var(--sem-warning-text)', border: '1px solid var(--sem-warning-border)' }}
                  >
                    <AlertCircle className="w-3 h-3" />
                    {issueCount} {issueCount === 1 ? 'issue' : 'issues'} — dismiss
                  </button>
                )}
                <button
                  onClick={() => void handleDetectIssues()}
                  disabled={detecting}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50"
                  style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                >
                  {detecting
                    ? <Loader2 className="w-3 h-3 animate-spin" />
                    : <Sparkles className="w-3 h-3" />}
                  Detect Issues
                </button>
                <button
                  onClick={() => void loadRubric()}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
                  title="Reload from server"
                  style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
            </div>

            <DescriptorMatrix
              criteria={rubric.criteria}
              levels={rubric.levels}
              descriptors={descriptors}
              issues={issues}
              onUpdate={handleDescriptorUpdate}
              onAIFill={handleAIFill}
              aiLoading={aiLoading}
            />
          </div>

          {/* Criteria + Levels summary */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Criteria</h3>
              </CardHeader>
              <CardContent className="p-0">
                {rubric.criteria.map((c, i) => (
                  <div
                    key={c.id}
                    className="px-4 py-2.5 flex items-center gap-3"
                    style={{ borderBottom: i < rubric.criteria.length - 1 ? '1px solid var(--t-border)' : undefined }}
                  >
                    <span className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                      {i + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium truncate" style={{ color: 'var(--t-text)' }}>{c.title}</p>
                      {c.description && <p className="text-[10px] truncate" style={{ color: 'var(--t-text-muted)' }}>{c.description}</p>}
                    </div>
                    <span className="text-[10px] font-medium shrink-0" style={{ color: 'var(--t-text-muted)' }}>×{c.weight}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Performance Levels</h3>
              </CardHeader>
              <CardContent className="p-0">
                {rubric.levels.map((l, i) => (
                  <div
                    key={l.id}
                    className="px-4 py-2.5 flex items-center gap-3"
                    style={{ borderBottom: i < rubric.levels.length - 1 ? '1px solid var(--t-border)' : undefined }}
                  >
                    <span className="w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shrink-0" style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
                      {l.points}
                    </span>
                    <p className="text-xs font-medium flex-1" style={{ color: 'var(--t-text)' }}>{l.label}</p>
                    <span className="text-[10px] shrink-0" style={{ color: 'var(--t-text-muted)' }}>{l.points} {l.points === 1 ? 'pt' : 'pts'}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ── Preview Tab ── */}
      {tab === 'preview' && (
        <RubricPreview
          title={title || rubric.title}
          description={description || rubric.description}
          educationLevel={rubric.educationLevel}
          type={rubric.type}
          scoringType={rubric.scoringType}
          criteria={rubric.criteria}
          levels={rubric.levels}
          descriptors={previewDescriptorMap}
          maxScore={rubric.maxScore}
          showExport
        />
      )}
    </div>
  );
}
