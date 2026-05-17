'use client';

/**
 * DevModeToggle — A styled toggle switch for Live Mode / Developer Mode.
 * Designed to sit in the sidebar footer or settings panel.
 */

import { useDevMode } from './DevModeProvider';
import { Code2, Radio } from 'lucide-react';

export function DevModeToggle() {
  const { mode, isDevMode, toggleMode } = useDevMode();

  return (
    <button
      onClick={toggleMode}
      className="flex items-center gap-2 w-full px-3 py-2 rounded-lg text-sm transition-colors hover:bg-[var(--t-sidebar-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
      style={{ color: isDevMode ? '#f59e0b' : 'var(--t-sidebar-subtle)' }}
      aria-label={`Switch to ${isDevMode ? 'Live' : 'Developer'} mode`}
      aria-pressed={isDevMode}
      role="switch"
    >
      {/* Toggle track */}
      <div
        className="relative w-9 h-5 rounded-full shrink-0 transition-colors duration-200"
        style={{
          background: isDevMode
            ? 'linear-gradient(135deg, #f59e0b, #d97706)'
            : 'var(--t-sidebar-border, rgba(255,255,255,0.15))',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform duration-200"
          style={{ transform: isDevMode ? 'translateX(18px)' : 'translateX(2px)' }}
        />
      </div>
      {/* Label + icon */}
      <span className="flex items-center gap-1.5 text-xs font-medium truncate">
        {isDevMode ? (
          <>
            <Code2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Developer
          </>
        ) : (
          <>
            <Radio className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Live
          </>
        )}
      </span>
      {isDevMode && (
        <span
          className="ml-auto text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider shrink-0"
          style={{ background: 'rgba(245,158,11,0.2)', color: '#f59e0b' }}
        >
          DEV
        </span>
      )}
    </button>
  );
}
