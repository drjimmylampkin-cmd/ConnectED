'use client';

/**
 * DevModeProvider — Client-side toggle between Live Mode and Developer Mode.
 *
 * Developer Mode enables:
 *  - Mock data from lib/data/generators (via MSW service worker)
 *  - Data hallucinations (AI endpoints return synthetic responses)
 *  - Stub integrations (LTI, Turnitin, Teams/Zoom return mock payloads)
 *
 * Live Mode disables all of the above — only real API data is used.
 *
 * State is persisted to localStorage so it survives page reloads.
 */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';

// ─── types ──────────────────────────────────────────────────────────────────

export type DevModeState = 'live' | 'developer';

interface DevModeConfig {
  /** Allow MSW mock handlers to intercept API calls */
  mockData: boolean;
  /** Allow AI endpoints to return synthetic/hallucinated responses */
  hallucinations: boolean;
  /** Allow stub integrations (LTI, Turnitin, video conferencing) */
  stubs: boolean;
}

interface DevModeContextValue {
  mode: DevModeState;
  isDevMode: boolean;
  config: DevModeConfig;
  toggleMode: () => void;
  setMode: (mode: DevModeState) => void;
  updateConfig: (partial: Partial<DevModeConfig>) => void;
}

// ─── defaults ───────────────────────────────────────────────────────────────

const STORAGE_KEY = 'connected-dev-mode';
const CONFIG_KEY = 'connected-dev-mode-config';

const LIVE_CONFIG: DevModeConfig = {
  mockData: false,
  hallucinations: false,
  stubs: false,
};

const DEV_CONFIG: DevModeConfig = {
  mockData: true,
  hallucinations: true,
  stubs: true,
};

// ─── context ────────────────────────────────────────────────────────────────

const DevModeContext = createContext<DevModeContextValue>({
  mode: 'live',
  isDevMode: false,
  config: LIVE_CONFIG,
  toggleMode: () => {},
  setMode: () => {},
  updateConfig: () => {},
});

export function useDevMode() {
  return useContext(DevModeContext);
}

// ─── persistence helpers ────────────────────────────────────────────────────

function loadMode(): DevModeState {
  if (typeof window === 'undefined') return 'live';
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'developer' ? 'developer' : 'live';
  } catch {
    return 'live';
  }
}

function saveMode(mode: DevModeState) {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch { /* localStorage unavailable */ }
}

function loadConfig(): DevModeConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = localStorage.getItem(CONFIG_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as DevModeConfig;
  } catch {
    return null;
  }
}

function saveConfig(config: DevModeConfig) {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch { /* localStorage unavailable */ }
}

// ─── MSW integration ────────────────────────────────────────────────────────

let mswStarted = false;

async function startMSW() {
  if (mswStarted) return;
  if (typeof window === 'undefined') return;
  try {
    const { startDemoMockWorker } = await import('@/lib/mocks/browser');
    await startDemoMockWorker();
    mswStarted = true;
  } catch {
    // MSW not available — this is fine in production builds
  }
}

async function stopMSW() {
  if (!mswStarted) return;
  try {
    const { worker } = await import('@/lib/mocks/browser');
    worker?.stop();
    mswStarted = false;
  } catch {
    // MSW not available
  }
}

// ─── provider ───────────────────────────────────────────────────────────────

export function DevModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<DevModeState>('live');
  const [config, setConfig] = useState<DevModeConfig>(LIVE_CONFIG);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate from localStorage on mount
  useEffect(() => {
    const savedMode = loadMode();
    const savedConfig = loadConfig();
    setModeState(savedMode);
    setConfig(savedConfig ?? (savedMode === 'developer' ? DEV_CONFIG : LIVE_CONFIG));
    setHydrated(true);
  }, []);

  // Toggle MSW when mode changes (after hydration)
  useEffect(() => {
    if (!hydrated) return;
    if (mode === 'developer' && config.mockData) {
      void startMSW();
    } else {
      void stopMSW();
    }
  }, [mode, config.mockData, hydrated]);

  const setMode = useCallback((newMode: DevModeState) => {
    setModeState(newMode);
    saveMode(newMode);
    const newConfig = newMode === 'developer' ? DEV_CONFIG : LIVE_CONFIG;
    setConfig(newConfig);
    saveConfig(newConfig);
  }, []);

  const toggleMode = useCallback(() => {
    setMode(mode === 'live' ? 'developer' : 'live');
  }, [mode, setMode]);

  const updateConfig = useCallback((partial: Partial<DevModeConfig>) => {
    setConfig(prev => {
      const next = { ...prev, ...partial };
      saveConfig(next);
      return next;
    });
  }, []);

  const isDevMode = mode === 'developer';

  return (
    <DevModeContext.Provider value={{ mode, isDevMode, config, toggleMode, setMode, updateConfig }}>
      {children}
    </DevModeContext.Provider>
  );
}
