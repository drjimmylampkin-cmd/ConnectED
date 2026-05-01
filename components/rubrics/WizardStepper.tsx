'use client';

import { Check } from 'lucide-react';

export interface WizardStep {
  label: string;
  description: string;
}

interface WizardStepperProps {
  steps: WizardStep[];
  current: number; // 1-based
}

export function WizardStepper({ steps, current }: WizardStepperProps) {
  return (
    <nav aria-label="Wizard steps" className="w-full">
      <ol className="flex items-center gap-0">
        {steps.map((step, i) => {
          const stepNum   = i + 1;
          const isDone    = stepNum < current;
          const isActive  = stepNum === current;
          const isPending = stepNum > current;

          return (
            <li key={step.label} className="flex items-center flex-1 min-w-0">
              {/* Step bubble + label */}
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all"
                  style={{
                    background:  isDone  ? 'var(--accent)'             : isActive ? 'var(--t-surface)' : 'var(--t-surface-alt)',
                    borderColor: isDone || isActive ? 'var(--accent)' : 'var(--t-border)',
                    color:       isDone  ? '#ffffff'                   : isActive ? 'var(--accent)'    : 'var(--t-text-muted)',
                  }}
                  aria-current={isActive ? 'step' : undefined}
                >
                  {isDone ? <Check className="w-4 h-4" aria-hidden="true" /> : stepNum}
                </div>
                <span
                  className="text-[10px] font-medium text-center leading-tight max-w-[64px] hidden sm:block"
                  style={{ color: isActive ? 'var(--accent)' : isPending ? 'var(--t-text-muted)' : 'var(--t-text-secondary)' }}
                >
                  {step.label}
                </span>
              </div>

              {/* Connector line between steps */}
              {i < steps.length - 1 && (
                <div
                  className="flex-1 h-0.5 mx-2 mt-[-14px] sm:mt-[-24px] transition-colors"
                  style={{ background: isDone ? 'var(--accent)' : 'var(--t-border)' }}
                  aria-hidden="true"
                />
              )}
            </li>
          );
        })}
      </ol>

      {/* Active step description — visible on mobile */}
      <p className="text-xs text-center mt-3 sm:hidden" style={{ color: 'var(--t-text-secondary)' }}>
        Step {current} of {steps.length}: <strong>{steps[current - 1]?.label}</strong>
        {steps[current - 1]?.description ? ` — ${steps[current - 1].description}` : ''}
      </p>
    </nav>
  );
}
