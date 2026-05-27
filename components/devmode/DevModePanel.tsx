'use client';

/**
 * DevModePanel — Expanded settings panel for Developer Mode.
 * Shows granular toggles for mock data, hallucinations, and stubs.
 * Only visible when Developer Mode is active.
 */

import { useDevMode } from './DevModeProvider';
import { Database, Sparkles, Plug } from 'lucide-react';

interface FeatureToggleProps {
  label: string;
  description: string;
  icon: React.ElementType;
  enabled: boolean;
  onToggle: () => void;
}

function FeatureToggle({ label, description, icon: Icon, enabled, onToggle }: FeatureToggleProps) {
  return (
    <button
      onClick={onToggle}
      className="flex items-start gap-3 w-full px-3 py-2.5 rounded-lg text-left transition-colors hover:bg-[var(--t-hover-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
      role="switch"
      aria-checked={enabled}
    >
      <Icon
        className="w-4 h-4 mt-0.5 shrink-0"
        style={{ color: enabled ? '#f59e0b' : 'var(--t-text-muted)' }}
        aria-hidden="true"
      />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>{label}</div>
        <div className="text-xs" style={{ color: 'var(--t-text-muted)' }}>{description}</div>
      </div>
      <div
        className="relative w-8 h-[18px] rounded-full shrink-0 mt-0.5 transition-colors duration-200"
        style={{
          background: enabled
            ? 'linear-gradient(135deg, #f59e0b, #d97706)'
            : 'var(--t-border)',
        }}
        aria-hidden="true"
      >
        <div
          className="absolute top-[2px] w-[14px] h-[14px] rounded-full bg-white shadow-sm transition-transform duration-200"
          style={{ transform: enabled ? 'translateX(15px)' : 'translateX(2px)' }}
        />
      </div>
    </button>
  );
}

export function DevModePanel() {
  const { isDevMode, config, updateConfig } = useDevMode();

  if (!isDevMode) return null;

  return (
    <div
      className="rounded-xl p-4"
      style={{
        background: 'var(--t-surface)',
        border: '1px solid var(--t-border)',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <div
          className="w-2 h-2 rounded-full animate-pulse"
          style={{ background: '#f59e0b' }}
          aria-hidden="true"
        />
        <h3 className="text-sm font-semibold" style={{ color: 'var(--t-text)' }}>
          Developer Mode Settings
        </h3>
      </div>
      <div className="space-y-1">
        <FeatureToggle
          label="Mock Data"
          description="Use generated mock data via MSW service worker"
          icon={Database}
          enabled={config.mockData}
          onToggle={() => updateConfig({ mockData: !config.mockData })}
        />
        <FeatureToggle
          label="AI Hallucinations"
          description="Allow AI endpoints to return synthetic responses"
          icon={Sparkles}
          enabled={config.hallucinations}
          onToggle={() => updateConfig({ hallucinations: !config.hallucinations })}
        />
        <FeatureToggle
          label="Stub Integrations"
          description="LTI, Turnitin, Teams/Zoom return mock payloads"
          icon={Plug}
          enabled={config.stubs}
          onToggle={() => updateConfig({ stubs: !config.stubs })}
        />
      </div>
    </div>
  );
}
