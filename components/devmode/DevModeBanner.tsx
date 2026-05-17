'use client';

/**
 * DevModeBanner — Persistent top banner shown when Developer Mode is active.
 * Warns that mock data, hallucinations, and stubs are in use.
 */

import { useDevMode } from './DevModeProvider';
import { AlertTriangle, X } from 'lucide-react';
import { useState } from 'react';

export function DevModeBanner() {
  const { isDevMode, config, toggleMode } = useDevMode();
  const [dismissed, setDismissed] = useState(false);

  if (!isDevMode || dismissed) return null;

  const activeFeatures: string[] = [];
  if (config.mockData) activeFeatures.push('Mock Data');
  if (config.hallucinations) activeFeatures.push('AI Hallucinations');
  if (config.stubs) activeFeatures.push('Stub Integrations');

  return (
    <div
      className="relative flex items-center justify-center gap-2 px-4 py-1.5 text-xs font-medium z-50"
      style={{
        background: 'linear-gradient(90deg, #f59e0b, #d97706)',
        color: '#1c1917',
      }}
      role="status"
      aria-live="polite"
    >
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>
        <strong>Developer Mode</strong>
        {activeFeatures.length > 0 && (
          <> — {activeFeatures.join(', ')} enabled</>
        )}
      </span>
      <button
        onClick={toggleMode}
        className="ml-2 px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider transition-colors hover:bg-black/10"
        style={{ border: '1px solid rgba(0,0,0,0.2)' }}
      >
        Switch to Live
      </button>
      <button
        onClick={() => setDismissed(true)}
        className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded transition-colors hover:bg-black/10"
        aria-label="Dismiss banner"
      >
        <X className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
