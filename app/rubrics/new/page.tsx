'use client';

import { useReducer, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChevronRight, ChevronLeft, Plus, Trash2, ArrowUp, ArrowDown,
  Save, Loader2, AlertCircle, Sparkles, Check, LayoutGrid,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/Card';
import { Alert } from '@/components/ui/Alert';
import { Button } from '@/components/ui/Button';
import { WizardStepper, type WizardStep } from '@/components/rubrics/WizardStepper';
import { DescriptorMatrix } from '@/components/rubrics/DescriptorMatrix';
import { RubricPreview } from '@/components/rubrics/RubricPreview';
import { trackClient } from '@/lib/analytics/track';

// ─── Types ────────────────────────────────────────────────────────────────────

type RubricType  = 'analytic' | 'holistic' | 'single_point';
type ScoringType = 'weighted' | 'equal';

interface WizardCriterion {
  id:          string;
  title:       string;
  description: string;
  weight:      number; // 1–10
}

interface WizardLevel {
  id:     string;
  label:  string;
  points: number;
}

interface WizardState {
  step: number;
  // Step 1
  title:          string;
  description:    string;
  type:           RubricType;
  educationLevel: string;
  numLevels:      number;
  assignmentId:   string;
  // Step 2
  criteria: WizardCriterion[];
  // Step 3
  levels: WizardLevel[];
  // Step 4
  descriptors: Record<string, string>;   // `${criterionId}:${levelId}` → text
  issues:      Record<string, string>;   // same key → issue type
  // Step 5
  scoringType: ScoringType;
  // Meta
  savedId:      string | null;
  saving:       boolean;
  saveError:    string | null;
  aiLoading:    string | null; // criterionId or 'criteria'
  aiSuggested:  boolean;
}

type WizardAction =
  | { type: 'SET_STEP'; step: number }
  | { type: 'SET_FIELD'; field: keyof WizardState; value: unknown }
  | { type: 'ADD_CRITERION' }
  | { type: 'REMOVE_CRITERION'; id: string }
  | { type: 'UPDATE_CRITERION'; id: string; field: keyof WizardCriterion; value: string | number }
  | { type: 'MOVE_CRITERION'; id: string; dir: 'up' | 'down' }
  | { type: 'SET_CRITERIA'; criteria: WizardCriterion[] }
  | { type: 'SYNC_LEVELS'; numLevels: number }
  | { type: 'UPDATE_LEVEL'; id: string; field: keyof WizardLevel; value: string | number }
  | { type: 'UPDATE_DESCRIPTOR'; key: string; text: string }
  | { type: 'BULK_DESCRIPTORS'; descriptors: Record<string, string> }
  | { type: 'SET_ISSUES'; issues: Record<string, string> }
  | { type: 'SET_SAVING'; saving: boolean; error?: string | null }
  | { type: 'SET_SAVED_ID'; id: string }
  | { type: 'SET_AI_LOADING'; id: string | null };

const LEVEL_TEMPLATES: Record<number, Array<{ label: string; points: number }>> = {
  3: [{ label: 'Proficient', points: 3 }, { label: 'Developing', points: 2 }, { label: 'Beginning', points: 1 }],
  4: [{ label: 'Exemplary', points: 4 }, { label: 'Proficient', points: 3 }, { label: 'Developing', points: 2 }, { label: 'Beginning', points: 1 }],
  5: [{ label: 'Distinguished', points: 5 }, { label: 'Proficient', points: 4 }, { label: 'Developing', points: 3 }, { label: 'Beginning', points: 2 }, { label: 'Insufficient', points: 1 }],
};

function buildLevels(num: number): WizardLevel[] {
  return (LEVEL_TEMPLATES[num] ?? LEVEL_TEMPLATES[4]).map(l => ({ id: crypto.randomUUID(), ...l }));
}

const INITIAL: WizardState = {
  step: 1,
  title: '', description: '', type: 'analytic',
  educationLevel: 'High School', numLevels: 4, assignmentId: '',
  criteria: [
    { id: crypto.randomUUID(), title: '', description: '', weight: 1 },
    { id: crypto.randomUUID(), title: '', description: '', weight: 1 },
  ],
  levels:      buildLevels(4),
  descriptors: {}, issues: {},
  scoringType: 'equal',
  savedId: null, saving: false, saveError: null, aiLoading: null, aiSuggested: false,
};

function reducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'SET_STEP':
      return { ...state, step: action.step };
    case 'SET_FIELD':
      return { ...state, [action.field]: action.value };
    case 'ADD_CRITERION':
      return { ...state, criteria: [...state.criteria, { id: crypto.randomUUID(), title: '', description: '', weight: 1 }] };
    case 'REMOVE_CRITERION':
      return { ...state, criteria: state.criteria.filter(c => c.id !== action.id) };
    case 'UPDATE_CRITERION':
      return { ...state, criteria: state.criteria.map(c => c.id === action.id ? { ...c, [action.field]: action.value } : c) };
    case 'MOVE_CRITERION': {
      const idx  = state.criteria.findIndex(c => c.id === action.id);
      const next = [...state.criteria];
      const swap = action.dir === 'up' ? idx - 1 : idx + 1;
      if (swap < 0 || swap >= next.length) return state;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return { ...state, criteria: next };
    }
    case 'SET_CRITERIA':
      return { ...state, criteria: action.criteria, aiSuggested: true };
    case 'SYNC_LEVELS':
      return { ...state, numLevels: action.numLevels, levels: buildLevels(action.numLevels) };
    case 'UPDATE_LEVEL':
      return { ...state, levels: state.levels.map(l => l.id === action.id ? { ...l, [action.field]: action.value } : l) };
    case 'UPDATE_DESCRIPTOR':
      return { ...state, descriptors: { ...state.descriptors, [action.key]: action.text } };
    case 'BULK_DESCRIPTORS':
      return { ...state, descriptors: { ...state.descriptors, ...action.descriptors } };
    case 'SET_ISSUES':
      return { ...state, issues: action.issues };
    case 'SET_SAVING':
      return { ...state, saving: action.saving, saveError: action.error ?? state.saveError };
    case 'SET_SAVED_ID':
      return { ...state, savedId: action.id };
    case 'SET_AI_LOADING':
      return { ...state, aiLoading: action.id };
    default:
      return state;
  }
}

// ─── Wizard step definitions ──────────────────────────────────────────────────

const STEPS: WizardStep[] = [
  { label: 'Setup',       description: 'Name and configure your rubric' },
  { label: 'Criteria',    description: 'Define what will be assessed' },
  { label: 'Levels',      description: 'Set performance level labels' },
  { label: 'Descriptors', description: 'Fill the assessment matrix' },
  { label: 'Scoring',     description: 'Configure point distribution' },
  { label: 'Review',      description: 'Preview and export' },
];

const EDUCATION_LEVELS = [
  '6th Grade', '7th Grade', '8th Grade',
  '9th Grade', '10th Grade', '11th Grade', '12th Grade',
  'AP / 11th–12th Grade', 'High School', 'College', 'Graduate',
];

// ─── Utility ──────────────────────────────────────────────────────────────────

function computeMax(criteria: WizardCriterion[], levels: WizardLevel[], scoringType: ScoringType): number {
  const maxPts = levels.length > 0 ? Math.max(...levels.map(l => l.points)) : 4;
  if (scoringType === 'equal') return maxPts * criteria.length;
  return criteria.reduce((s, c) => s + maxPts * c.weight, 0);
}

function labelStyle(active: boolean) {
  return { color: active ? 'var(--t-text)' : 'var(--t-text-secondary)', fontSize: 14, fontWeight: active ? 600 : 400 };
}

// ─── Step components ──────────────────────────────────────────────────────────

function InputRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium" style={{ color: 'var(--t-text-secondary)' }}>{label}</label>
      {children}
    </div>
  );
}

function ThemedInput({ ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="w-full px-3 py-2 rounded-lg text-sm"
      style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
    />
  );
}

function ThemedSelect({ children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className="w-full px-3 py-2 rounded-lg text-sm appearance-none"
      style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
    >
      {children}
    </select>
  );
}

function ThemedTextarea({ ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className="w-full px-3 py-2 rounded-lg text-sm resize-none"
      style={{ background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' }}
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function NewRubricPage() {
  const [state, dispatch] = useReducer(reducer, INITIAL);
  const router = useRouter();
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    trackClient('page.view', { page: 'rubrics/new' });
  }, []);

  // Autosave: debounce 3s after any descriptor or criterion change in steps 2–5
  useEffect(() => {
    if (state.step < 2 || !state.title) return;
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => void autoSave(), 3000);
    return () => { if (autosaveTimer.current) clearTimeout(autosaveTimer.current); };
  }, [state.descriptors, state.criteria, state.levels, state.scoringType]); // eslint-disable-line react-hooks/exhaustive-deps

  async function autoSave() {
    if (!state.title || state.saving) return;
    if (state.savedId) {
      // Patch descriptors only (cheap operation)
      const cells = Object.fromEntries(Object.entries(state.descriptors).filter(([, v]) => v.trim()));
      if (Object.keys(cells).length > 0) {
        await fetch(`/api/rubrics/${state.savedId}/descriptors`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cells }),
        }).catch(() => null);
      }
    }
  }

  async function saveRubric() {
    if (!state.title.trim()) { dispatch({ type: 'SET_FIELD', field: 'saveError', value: 'Please enter a rubric title before saving.' }); return; }
    dispatch({ type: 'SET_SAVING', saving: true, error: null });

    try {
      const body = {
        title:          state.title,
        description:    state.description || undefined,
        type:           state.type,
        educationLevel: state.educationLevel,
        scoringType:    state.scoringType,
        criteria:       state.criteria.filter(c => c.title.trim()).map(c => ({ title: c.title, description: c.description || undefined, weight: c.weight })),
        levels:         state.levels.map(l => ({ label: l.label, points: l.points })),
      };

      let rubricId = state.savedId;
      if (rubricId) {
        await fetch(`/api/rubrics/${rubricId}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title: body.title, description: body.description, scoringType: body.scoringType }),
        });
      } else {
        const res  = await fetch('/api/rubrics', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? 'Failed to create rubric');
        rubricId = data.data.id;
        dispatch({ type: 'SET_SAVED_ID', id: rubricId! });
      }

      // Save descriptors
      const cells = Object.fromEntries(Object.entries(state.descriptors).filter(([, v]) => v.trim()));
      if (Object.keys(cells).length > 0 && rubricId) {
        await fetch(`/api/rubrics/${rubricId}/descriptors`, {
          method: 'PATCH', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cells }),
        });
      }

      trackClient('rubric.save', { rubricId: rubricId! });
      dispatch({ type: 'SET_SAVING', saving: false });
    } catch (e) {
      dispatch({ type: 'SET_SAVING', saving: false, error: e instanceof Error ? e.message : 'Save failed. Please try again.' });
    }
  }

  async function handleAISuggestCriteria() {
    if (!state.title) return;
    dispatch({ type: 'SET_AI_LOADING', id: 'criteria' });
    try {
      const res = await fetch(`/api/rubrics/${state.savedId ?? 'new'}/ai-suggest`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'suggest_criteria',
          assignmentTitle: state.title, assignmentDescription: state.description,
          educationLevel: state.educationLevel, rubricType: state.type,
          numCriteria: state.criteria.length || 5,
        }),
      });
      const data = await res.json();
      if (data?.data?.suggestions) {
        dispatch({
          type: 'SET_CRITERIA',
          criteria: data.data.suggestions.map((s: { title: string; description: string; weight: number }) => ({
            id: crypto.randomUUID(), title: s.title, description: s.description, weight: s.weight,
          })),
        });
      }
    } catch { /* non-fatal */ } finally {
      dispatch({ type: 'SET_AI_LOADING', id: null });
    }
  }

  async function handleAIFillDescriptors(criterionId: string) {
    const criterion = state.criteria.find(c => c.id === criterionId);
    if (!criterion) return;
    dispatch({ type: 'SET_AI_LOADING', id: criterionId });
    try {
      const res = await fetch(`/api/rubrics/${state.savedId ?? 'new'}/ai-suggest`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_descriptors',
          criterionTitle: criterion.title, criterionDescription: criterion.description,
          levels: state.levels.map(l => ({ id: l.id, label: l.label, points: l.points })),
          educationLevel: state.educationLevel,
        }),
      });
      const data = await res.json();
      if (data?.data?.descriptors) {
        const newCells: Record<string, string> = {};
        for (const d of data.data.descriptors as { levelId: string; text: string }[]) {
          newCells[`${criterionId}:${d.levelId}`] = d.text;
        }
        dispatch({ type: 'BULK_DESCRIPTORS', descriptors: newCells });
      }
    } catch { /* non-fatal */ } finally {
      dispatch({ type: 'SET_AI_LOADING', id: null });
    }
  }

  async function handleDetectIssues() {
    const descriptors = Object.entries(state.descriptors)
      .filter(([, v]) => v.trim())
      .map(([key, text]) => ({ key, text }));
    if (!descriptors.length) return;
    try {
      const res = await fetch(`/api/rubrics/${state.savedId ?? 'new'}/ai-suggest`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'detect_issues', descriptors }),
      });
      const data = await res.json();
      if (data?.data?.issues) {
        const issueMap: Record<string, string> = {};
        for (const issue of data.data.issues as { key: string; issue: string }[]) {
          issueMap[issue.key] = issue.issue;
        }
        dispatch({ type: 'SET_ISSUES', issues: issueMap });
      }
    } catch { /* non-fatal */ }
  }

  const maxScore = computeMax(state.criteria, state.levels, state.scoringType);
  const filledCells = Object.values(state.descriptors).filter(v => v.trim()).length;
  const totalCells  = state.criteria.length * state.levels.length;
  const issueCount  = Object.keys(state.issues).length;

  const canAdvance = [
    state.title.trim().length > 0,                                            // step 1
    state.criteria.some(c => c.title.trim()),                                 // step 2
    state.levels.every(l => l.label.trim() && l.points >= 0),                // step 3
    filledCells > 0,                                                          // step 4
    true,                                                                     // step 5
    true,                                                                     // step 6
  ];

  const inputBase = { background: 'var(--t-input-bg)', border: '1px solid var(--t-input-border)', color: 'var(--t-text)' };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6">

      {/* Page header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <LayoutGrid className="w-6 h-6" style={{ color: 'var(--accent)' }} />
          New Rubric
        </h1>
        <div className="flex items-center gap-2">
          {state.savedId && (
            <span className="text-xs flex items-center gap-1" style={{ color: 'var(--sem-success-text)' }}>
              <Check className="w-3 h-3" /> Saved
            </span>
          )}
          <Button
            onClick={() => void saveRubric()}
            disabled={state.saving || !state.title.trim()}
            icon={state.saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          >
            {state.saving ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </div>

      {state.saveError && <Alert variant="danger" onDismiss={() => dispatch({ type: 'SET_FIELD', field: 'saveError', value: null })}>{state.saveError}</Alert>}

      {/* Step progress */}
      <WizardStepper steps={STEPS} current={state.step} />

      {/* ── Step 1: Setup ─────────────────────────────────────────────────── */}
      {state.step === 1 && (
        <Card>
          <CardContent className="space-y-5 py-6">
            <div>
              <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--t-text)' }}>Rubric Setup</h2>
              <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Name your rubric and set its scope.</p>
            </div>

            <InputRow label="Assignment / Rubric Title *">
              <ThemedInput
                value={state.title}
                onChange={e => dispatch({ type: 'SET_FIELD', field: 'title', value: e.target.value })}
                placeholder="e.g. AP English Persuasive Essay"
                autoFocus
              />
            </InputRow>

            <InputRow label="Description">
              <ThemedTextarea
                value={state.description}
                onChange={e => dispatch({ type: 'SET_FIELD', field: 'description', value: e.target.value })}
                placeholder="Optional context for students and fellow teachers…"
                rows={3}
              />
            </InputRow>

            <div className="grid sm:grid-cols-2 gap-4">
              <InputRow label="Rubric Type">
                <ThemedSelect
                  value={state.type}
                  onChange={e => dispatch({ type: 'SET_FIELD', field: 'type', value: e.target.value })}
                >
                  <option value="analytic">Analytic — criteria scored separately</option>
                  <option value="holistic">Holistic — single overall judgment</option>
                  <option value="single_point">Single-Point — one proficiency column</option>
                </ThemedSelect>
              </InputRow>

              <InputRow label="Education Level">
                <ThemedSelect
                  value={state.educationLevel}
                  onChange={e => dispatch({ type: 'SET_FIELD', field: 'educationLevel', value: e.target.value })}
                >
                  {EDUCATION_LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                </ThemedSelect>
              </InputRow>
            </div>

            <InputRow label={`Performance Levels: ${state.numLevels}`}>
              <div className="flex items-center gap-3">
                <input
                  type="range" min={3} max={5} step={1}
                  value={state.numLevels}
                  onChange={e => dispatch({ type: 'SYNC_LEVELS', numLevels: Number(e.target.value) })}
                  className="flex-1 accent-[color:var(--accent)]"
                />
                <div className="flex gap-2">
                  {[3, 4, 5].map(n => (
                    <button
                      key={n}
                      onClick={() => dispatch({ type: 'SYNC_LEVELS', numLevels: n })}
                      className="w-8 h-8 rounded-lg text-sm font-semibold transition-colors"
                      style={{
                        background: state.numLevels === n ? 'var(--accent)' : 'var(--t-surface-alt)',
                        color:      state.numLevels === n ? 'white'          : 'var(--t-text-secondary)',
                        border:     '1px solid var(--t-border)',
                      }}
                    >{n}</button>
                  ))}
                </div>
              </div>
              <p className="text-xs mt-1" style={{ color: 'var(--t-text-muted)' }}>
                This will reset your performance level labels.
              </p>
            </InputRow>
          </CardContent>
        </Card>
      )}

      {/* ── Step 2: Criteria ──────────────────────────────────────────────── */}
      {state.step === 2 && (
        <Card>
          <CardContent className="space-y-4 py-6">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div>
                <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--t-text)' }}>Criteria</h2>
                <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Define what will be assessed. Each row in your rubric.</p>
              </div>
              <button
                onClick={() => void handleAISuggestCriteria()}
                disabled={!state.title || state.aiLoading === 'criteria'}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
                style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}
              >
                {state.aiLoading === 'criteria'
                  ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  : <Sparkles className="w-3.5 h-3.5" />}
                {state.aiLoading === 'criteria' ? 'Suggesting…' : 'AI Suggest'}
              </button>
            </div>

            {state.aiSuggested && (
              <Alert variant="info">AI-suggested criteria applied. Edit any title or description below.</Alert>
            )}

            <div className="space-y-3">
              {state.criteria.map((c, idx) => (
                <div
                  key={c.id}
                  className="flex items-start gap-2 p-3 rounded-xl"
                  style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}
                >
                  {/* Move up/down */}
                  <div className="flex flex-col gap-1 mt-0.5">
                    <button onClick={() => dispatch({ type: 'MOVE_CRITERION', id: c.id, dir: 'up' })} disabled={idx === 0} className="p-0.5 rounded disabled:opacity-30" style={{ color: 'var(--t-text-muted)' }} aria-label="Move up">
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => dispatch({ type: 'MOVE_CRITERION', id: c.id, dir: 'down' })} disabled={idx === state.criteria.length - 1} className="p-0.5 rounded disabled:opacity-30" style={{ color: 'var(--t-text-muted)' }} aria-label="Move down">
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex-1 space-y-2 min-w-0">
                    <ThemedInput
                      value={c.title}
                      onChange={e => dispatch({ type: 'UPDATE_CRITERION', id: c.id, field: 'title', value: e.target.value })}
                      placeholder={`Criterion ${idx + 1} title (e.g. Thesis & Argument)`}
                    />
                    <ThemedInput
                      value={c.description}
                      onChange={e => dispatch({ type: 'UPDATE_CRITERION', id: c.id, field: 'description', value: e.target.value })}
                      placeholder="Optional description"
                    />
                  </div>

                  {/* Weight */}
                  <div className="shrink-0 w-20">
                    <label className="text-[10px] block mb-1 text-center" style={{ color: 'var(--t-text-muted)' }}>Weight ×{c.weight}</label>
                    <input
                      type="range" min={1} max={5} step={1} value={c.weight}
                      onChange={e => dispatch({ type: 'UPDATE_CRITERION', id: c.id, field: 'weight', value: Number(e.target.value) })}
                      className="w-full accent-[color:var(--accent)]"
                    />
                  </div>

                  <button
                    onClick={() => { if (state.criteria.length > 1) dispatch({ type: 'REMOVE_CRITERION', id: c.id }); }}
                    disabled={state.criteria.length <= 1}
                    className="p-1.5 rounded-lg transition-colors disabled:opacity-30 mt-0.5 shrink-0"
                    style={{ color: 'var(--sem-danger-text)' }}
                    aria-label="Remove criterion"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() => dispatch({ type: 'ADD_CRITERION' })}
              disabled={state.criteria.length >= 15}
              className="flex items-center gap-1.5 text-sm px-3 py-2 rounded-lg transition-colors disabled:opacity-50 w-full justify-center"
              style={{ border: '2px dashed var(--t-border)', color: 'var(--t-text-muted)' }}
            >
              <Plus className="w-4 h-4" /> Add Criterion
            </button>
          </CardContent>
        </Card>
      )}

      {/* ── Step 3: Performance Levels ────────────────────────────────────── */}
      {state.step === 3 && (
        <Card>
          <CardContent className="space-y-4 py-6">
            <div>
              <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--t-text)' }}>Performance Levels</h2>
              <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Edit the column headers and point values for your rubric.</p>
            </div>

            <div className="space-y-3">
              {state.levels.map((l, idx) => (
                <div key={l.id} className="flex items-center gap-3 p-3 rounded-xl" style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)' }}>
                  <span className="text-xs font-bold w-6 text-center shrink-0" style={{ color: 'var(--t-text-muted)' }}>{idx + 1}</span>
                  <input
                    value={l.label}
                    onChange={e => dispatch({ type: 'UPDATE_LEVEL', id: l.id, field: 'label', value: e.target.value })}
                    placeholder="Level label"
                    className="flex-1 px-3 py-1.5 rounded-lg text-sm"
                    style={inputBase}
                  />
                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number" min={0} max={100}
                      value={l.points}
                      onChange={e => dispatch({ type: 'UPDATE_LEVEL', id: l.id, field: 'points', value: Number(e.target.value) })}
                      className="w-16 px-2 py-1.5 rounded-lg text-sm text-center"
                      style={inputBase}
                    />
                    <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>pts</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-3 rounded-xl text-sm" style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}>
              Points scale: {state.levels.map(l => `${l.label} = ${l.points}`).join(' → ')}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Step 4: Descriptor Matrix ─────────────────────────────────────── */}
      {state.step === 4 && (
        <div className="space-y-3">
          <Card>
            <CardContent className="py-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <h2 className="text-base font-semibold" style={{ color: 'var(--t-text)' }}>Descriptor Matrix</h2>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>
                    {filledCells}/{totalCells} cells filled · Tab to move between cells
                  </p>
                </div>
                <button
                  onClick={() => void handleDetectIssues()}
                  disabled={filledCells === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-50"
                  style={{ background: 'var(--t-surface-alt)', border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
                >
                  <AlertCircle className="w-3.5 h-3.5" /> Detect Issues
                </button>
              </div>
              {issueCount > 0 && (
                <Alert variant="warning" className="mt-3">
                  {issueCount} {issueCount === 1 ? 'issue' : 'issues'} detected. Cells are flagged inline.
                </Alert>
              )}
            </CardContent>
          </Card>

          <DescriptorMatrix
            criteria={state.criteria.filter(c => c.title.trim()).map(c => ({
              id: c.id, title: c.title, description: c.description || null, weight: c.weight,
            }))}
            levels={state.levels.map(l => ({ id: l.id, label: l.label, points: l.points }))}
            descriptors={state.descriptors}
            issues={state.issues}
            onUpdate={(key, text) => dispatch({ type: 'UPDATE_DESCRIPTOR', key, text })}
            onAIFill={handleAIFillDescriptors}
            aiLoading={state.aiLoading}
          />
        </div>
      )}

      {/* ── Step 5: Scoring Configuration ────────────────────────────────── */}
      {state.step === 5 && (
        <Card>
          <CardContent className="space-y-5 py-6">
            <div>
              <h2 className="text-base font-semibold mb-0.5" style={{ color: 'var(--t-text)' }}>Scoring Configuration</h2>
              <p className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>Choose how criterion weights affect the final score.</p>
            </div>

            {/* Scoring type toggle */}
            <div className="grid sm:grid-cols-2 gap-3">
              {(['equal', 'weighted'] as const).map(st => (
                <button
                  key={st}
                  onClick={() => dispatch({ type: 'SET_FIELD', field: 'scoringType', value: st })}
                  className="p-4 rounded-xl text-left transition-all"
                  style={{
                    background: state.scoringType === st ? 'var(--t-accent-light)' : 'var(--t-surface-alt)',
                    border:     `2px solid ${state.scoringType === st ? 'var(--accent)' : 'var(--t-border)'}`,
                  }}
                >
                  <p className="text-sm font-semibold" style={labelStyle(state.scoringType === st)}>
                    {st === 'equal' ? 'Equal Distribution' : 'Weighted'}
                  </p>
                  <p className="text-xs mt-1" style={{ color: 'var(--t-text-muted)' }}>
                    {st === 'equal'
                      ? 'All criteria contribute equally. Simple and transparent.'
                      : 'Use the weight multipliers set per criterion. Heavier criteria have more impact.'}
                  </p>
                </button>
              ))}
            </div>

            {/* Score breakdown table */}
            <div className="rounded-xl overflow-hidden" style={{ border: '1px solid var(--t-border)' }}>
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr style={{ background: 'var(--t-surface-alt)' }}>
                    <th className="px-4 py-2.5 text-left text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Criterion</th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Weight</th>
                    <th className="px-4 py-2.5 text-center text-xs font-semibold" style={{ color: 'var(--t-text-secondary)' }}>Max Points</th>
                  </tr>
                </thead>
                <tbody>
                  {state.criteria.filter(c => c.title.trim()).map((c, i) => {
                    const maxPts = state.levels.length > 0 ? Math.max(...state.levels.map(l => l.points)) : 4;
                    const pts    = state.scoringType === 'equal' ? maxPts : maxPts * c.weight;
                    return (
                      <tr key={c.id} style={{ borderTop: i > 0 ? '1px solid var(--t-border)' : undefined }}>
                        <td className="px-4 py-2.5" style={{ color: 'var(--t-text)' }}>{c.title}</td>
                        <td className="px-4 py-2.5 text-center text-xs" style={{ color: 'var(--t-text-muted)' }}>
                          {state.scoringType === 'weighted' ? `×${c.weight}` : '×1'}
                        </td>
                        <td className="px-4 py-2.5 text-center font-semibold" style={{ color: 'var(--accent)' }}>{pts} pts</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr style={{ background: 'var(--t-surface-alt)', borderTop: '2px solid var(--t-border)' }}>
                    <td className="px-4 py-2.5 text-sm font-bold" style={{ color: 'var(--t-text)' }}>Total</td>
                    <td />
                    <td className="px-4 py-2.5 text-center text-base font-bold" style={{ color: 'var(--accent)' }}>{maxScore} pts</td>
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Template / publish toggles */}
            <div className="flex flex-wrap gap-6">
              {(['isTemplate', 'isPublished'] as const).map(field => {
                const val = state[field as keyof WizardState] as boolean;
                return (
                  <label key={field} className="flex items-center gap-2 cursor-pointer">
                    <div
                      onClick={() => dispatch({ type: 'SET_FIELD', field, value: !val })}
                      className="w-10 h-6 rounded-full relative transition-colors cursor-pointer"
                      style={{ background: val ? 'var(--accent)' : 'var(--t-border)' }}
                      role="switch"
                      aria-checked={val}
                    >
                      <span className="absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform" style={{ left: val ? 22 : 4 }} />
                    </div>
                    <span className="text-sm" style={{ color: 'var(--t-text-secondary)' }}>
                      {field === 'isTemplate' ? 'Save as template' : 'Publish to students'}
                    </span>
                  </label>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* ── Step 6: Review & Export ───────────────────────────────────────── */}
      {state.step === 6 && (
        <RubricPreview
          title={state.title}
          description={state.description}
          educationLevel={state.educationLevel}
          type={state.type}
          scoringType={state.scoringType}
          criteria={state.criteria.filter(c => c.title.trim())}
          levels={state.levels}
          descriptors={state.descriptors}
          maxScore={maxScore}
          showExport
        />
      )}

      {/* ── Navigation ───────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={() => state.step > 1 ? dispatch({ type: 'SET_STEP', step: state.step - 1 }) : router.push('/rubrics')}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-colors"
          style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
        >
          <ChevronLeft className="w-4 h-4" /> {state.step === 1 ? 'Cancel' : 'Back'}
        </button>

        <div className="flex items-center gap-2">
          <span className="text-xs" style={{ color: 'var(--t-text-muted)' }}>
            Step {state.step} of {STEPS.length}
          </span>

          {state.step < STEPS.length ? (
            <button
              onClick={() => dispatch({ type: 'SET_STEP', step: state.step + 1 })}
              disabled={!canAdvance[state.step - 1]}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                void saveRubric().then(() => {
                  if (!state.saveError) router.push('/rubrics');
                });
              }}
              disabled={state.saving}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-50"
              style={{ background: 'var(--accent)' }}
            >
              {state.saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {state.saving ? 'Saving…' : 'Save & Finish'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
