'use client';

/**
 * DescriptorMatrix — the core rubric grid editor.
 *
 * Grid layout:  Criteria (rows) × Performance Levels (columns)
 * Each cell is an independently controlled textarea that only notifies the
 * parent on blur or Tab/Arrow navigation — zero parent re-renders per keystroke.
 *
 * Keyboard navigation:
 *   Tab            → next cell (wraps to next row)
 *   Shift+Tab      → previous cell
 *   ↑ (at top)     → cell above
 *   ↓ (at bottom)  → cell below
 *   ←/→            → not intercepted (normal text cursor movement)
 */

import { useRef, useState, useEffect, useCallback, memo } from 'react';
import { Sparkles, Loader2, AlertTriangle } from 'lucide-react';

export interface MatrixCriterion {
  id: string;
  title: string;
  description: string | null;
  weight: number;
}

export interface MatrixLevel {
  id: string;
  label: string;
  points: number;
}

interface DescriptorMatrixProps {
  criteria: MatrixCriterion[];
  levels:   MatrixLevel[];
  descriptors: Record<string, string>;   // `${criterionId}:${levelId}` → text
  issues?:  Record<string, 'vague' | 'duplicate' | 'too_short' | 'inconsistent_scale'>;
  onUpdate: (key: string, text: string) => void;
  onAIFill?: (criterionId: string) => Promise<void>;
  aiLoading?: string | null; // criterionId currently loading
  readOnly?: boolean;
}

// ─── Cell component ───────────────────────────────────────────────────────────

interface CellProps {
  value:      string;
  placeholder: string;
  issue?:     string;
  readOnly?:  boolean;
  onCommit:   (text: string) => void;
  onNavigate: (dir: 'next' | 'prev' | 'up' | 'down') => void;
  cellRef:    (el: HTMLTextAreaElement | null) => void;
}

const MatrixCell = memo(function MatrixCell({
  value, placeholder, issue, readOnly, onCommit, onNavigate, cellRef,
}: CellProps) {
  const [text, setText] = useState(value);

  // Sync when parent pushes an AI-generated value
  useEffect(() => { setText(value); }, [value]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (readOnly) return;
    const ta = e.currentTarget;

    if (e.key === 'Tab') {
      e.preventDefault();
      onCommit(ta.value);
      onNavigate(e.shiftKey ? 'prev' : 'next');
      return;
    }
    if (e.key === 'ArrowUp') {
      // Navigate up only when cursor is on the first line
      const beforeCursor = ta.value.slice(0, ta.selectionStart);
      if (!beforeCursor.includes('\n')) {
        e.preventDefault();
        onCommit(ta.value);
        onNavigate('up');
      }
      return;
    }
    if (e.key === 'ArrowDown') {
      // Navigate down only when cursor is on the last line
      const afterCursor = ta.value.slice(ta.selectionEnd);
      if (!afterCursor.includes('\n')) {
        e.preventDefault();
        onCommit(ta.value);
        onNavigate('down');
      }
    }
  }, [readOnly, onCommit, onNavigate]);

  const issueColor = issue === 'vague'  ? 'var(--sem-warning-text)'
                   : issue ? 'var(--sem-danger-text)' : undefined;

  return (
    <div className="relative h-full">
      <textarea
        ref={cellRef}
        value={text}
        onChange={e => setText(e.target.value)}
        onBlur={() => onCommit(text)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        readOnly={readOnly}
        rows={5}
        className="w-full h-full resize-none px-2.5 py-2 text-xs leading-relaxed rounded-md transition-colors outline-none"
        style={{
          background:  'var(--t-input-bg)',
          border:      `1px solid ${issue ? issueColor : 'var(--t-input-border)'}`,
          color:       'var(--t-text)',
          boxShadow:   'none',
        }}
        onFocus={e => {
          (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent)';
          (e.currentTarget as HTMLElement).style.boxShadow  = '0 0 0 2px color-mix(in srgb, var(--accent) 20%, transparent)';
        }}
        onBlur={e => {
          (e.currentTarget as HTMLElement).style.borderColor = issue ? issueColor! : 'var(--t-input-border)';
          (e.currentTarget as HTMLElement).style.boxShadow  = 'none';
          onCommit((e.currentTarget as HTMLTextAreaElement).value);
        }}
      />
      {issue && (
        <AlertTriangle
          className="absolute top-1.5 right-1.5 w-3 h-3 pointer-events-none"
          style={{ color: issueColor }}
          aria-label={`Issue: ${issue}`}
        />
      )}
    </div>
  );
});

// ─── Matrix ───────────────────────────────────────────────────────────────────

export function DescriptorMatrix({
  criteria, levels, descriptors, issues = {}, onUpdate, onAIFill, aiLoading, readOnly,
}: DescriptorMatrixProps) {
  // 2-D ref grid: refs[rowIdx][colIdx]
  const cellRefs = useRef<Array<Array<HTMLTextAreaElement | null>>>([]);

  // Initialise ref grid dimensions whenever criteria/levels change
  useEffect(() => {
    cellRefs.current = criteria.map((_, r) =>
      levels.map((__, c) => cellRefs.current[r]?.[c] ?? null)
    );
  }, [criteria.length, levels.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const setRef = useCallback(
    (rowIdx: number, colIdx: number) => (el: HTMLTextAreaElement | null) => {
      if (!cellRefs.current[rowIdx]) cellRefs.current[rowIdx] = [];
      cellRefs.current[rowIdx][colIdx] = el;
    },
    [],
  );

  const navigate = useCallback(
    (rowIdx: number, colIdx: number, dir: 'next' | 'prev' | 'up' | 'down') => {
      const numRows = criteria.length;
      const numCols = levels.length;
      let r = rowIdx, c = colIdx;

      if (dir === 'next') {
        c++;
        if (c >= numCols) { c = 0; r = (r + 1) % numRows; }
      } else if (dir === 'prev') {
        c--;
        if (c < 0) { c = numCols - 1; r = (r - 1 + numRows) % numRows; }
      } else if (dir === 'up') {
        r = Math.max(0, r - 1);
      } else {
        r = Math.min(numRows - 1, r + 1);
      }

      cellRefs.current[r]?.[c]?.focus();
    },
    [criteria.length, levels.length],
  );

  if (criteria.length === 0 || levels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center rounded-xl" style={{ border: '2px dashed var(--t-border)' }}>
        <p className="text-sm" style={{ color: 'var(--t-text-muted)' }}>
          Add at least one criterion and configure performance levels to begin editing descriptors.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl" style={{ border: '1px solid var(--t-border)' }}>
      <table className="w-full border-collapse" style={{ minWidth: `${180 + levels.length * 220}px` }}>
        {/* Header row — performance levels */}
        <thead>
          <tr>
            <th
              className="text-left px-3 py-3 text-xs font-semibold w-44 sticky left-0 z-10"
              style={{ background: 'var(--t-surface-alt)', borderBottom: '2px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            >
              Criterion
            </th>
            {levels.map(level => (
              <th
                key={level.id}
                className="px-3 py-3 text-center"
                style={{ background: 'var(--t-surface-alt)', borderBottom: '2px solid var(--t-border)', borderLeft: '1px solid var(--t-border)', minWidth: 200 }}
              >
                <div className="text-xs font-bold" style={{ color: 'var(--t-text)' }}>{level.label}</div>
                <div className="text-[10px] font-normal mt-0.5" style={{ color: 'var(--t-text-muted)' }}>
                  {level.points} {level.points === 1 ? 'pt' : 'pts'}
                </div>
              </th>
            ))}
          </tr>
        </thead>

        {/* Body rows — one per criterion */}
        <tbody>
          {criteria.map((criterion, rowIdx) => {
            const isLoading = aiLoading === criterion.id;
            return (
              <tr
                key={criterion.id}
                style={{ borderBottom: rowIdx < criteria.length - 1 ? '1px solid var(--t-border)' : undefined }}
              >
                {/* Sticky criterion label column */}
                <td
                  className="px-3 py-3 align-top sticky left-0 z-10 w-44"
                  style={{ background: 'var(--t-surface)', borderRight: '2px solid var(--t-border)' }}
                >
                  <p className="text-xs font-semibold leading-snug mb-0.5" style={{ color: 'var(--t-text)' }}>
                    {criterion.title}
                  </p>
                  {criterion.description && (
                    <p className="text-[10px] leading-snug mb-1.5" style={{ color: 'var(--t-text-muted)' }}>
                      {criterion.description}
                    </p>
                  )}
                  {onAIFill && !readOnly && (
                    <button
                      onClick={() => void onAIFill(criterion.id)}
                      disabled={isLoading}
                      className="flex items-center gap-1 text-[10px] px-1.5 py-1 rounded-md transition-colors disabled:opacity-50"
                      style={{ background: 'var(--t-accent-light)', color: 'var(--accent)' }}
                      title="AI: generate all descriptors for this criterion"
                    >
                      {isLoading
                        ? <Loader2 className="w-3 h-3 animate-spin" />
                        : <Sparkles className="w-3 h-3" />}
                      {isLoading ? 'Generating…' : 'AI Fill'}
                    </button>
                  )}
                  <div className="text-[10px] mt-1.5 font-medium" style={{ color: 'var(--t-text-muted)' }}>
                    ×{criterion.weight}
                  </div>
                </td>

                {/* Descriptor cells */}
                {levels.map((level, colIdx) => {
                  const key   = `${criterion.id}:${level.id}`;
                  const issue = issues[key];
                  return (
                    <td
                      key={level.id}
                      className="p-1.5 align-top"
                      style={{ borderLeft: '1px solid var(--t-border)', verticalAlign: 'top' }}
                    >
                      <MatrixCell
                        value={descriptors[key] ?? ''}
                        placeholder={`Describe ${level.label.toLowerCase()} performance for "${criterion.title}"…`}
                        issue={issue}
                        readOnly={readOnly || isLoading}
                        onCommit={text => onUpdate(key, text)}
                        onNavigate={dir => navigate(rowIdx, colIdx, dir)}
                        cellRef={setRef(rowIdx, colIdx)}
                      />
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
