'use client';

/**
 * DevModeGuard — Conditional rendering based on DevMode state.
 *
 * Usage:
 *   <DevModeGuard require="developer">
 *     <MockDataPanel />       // only renders in developer mode
 *   </DevModeGuard>
 *
 *   <DevModeGuard require="live">
 *     <RealTimeDataFeed />    // only renders in live mode
 *   </DevModeGuard>
 *
 *   <DevModeGuard require="developer" feature="hallucinations">
 *     <AIHallucinationBadge /> // only if hallucinations sub-feature is on
 *   </DevModeGuard>
 */

import { type ReactNode } from 'react';
import { useDevMode, type DevModeState } from './DevModeProvider';

interface DevModeGuardProps {
  children: ReactNode;
  require: DevModeState;
  /** Optional: also check that a specific config feature is enabled */
  feature?: 'mockData' | 'hallucinations' | 'stubs';
  /** Optional: content to show when guard condition is NOT met */
  fallback?: ReactNode;
}

export function DevModeGuard({ children, require, feature, fallback = null }: DevModeGuardProps) {
  const { mode, config } = useDevMode();

  if (mode !== require) return <>{fallback}</>;

  if (feature && require === 'developer' && !config[feature]) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
