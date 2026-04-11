'use client';

import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import {
  type A11ySettings,
  defaultA11ySettings,
  loadA11ySettings,
  saveA11ySettings,
  applyA11ySettings,
} from '@/lib/accessibility';

interface A11yContextValue {
  settings: A11ySettings;
  updateSettings: (partial: Partial<A11ySettings>) => void;
  resetSettings: () => void;
}

const A11yContext = createContext<A11yContextValue>({
  settings: defaultA11ySettings,
  updateSettings: () => {},
  resetSettings: () => {},
});

export function useA11y() {
  return useContext(A11yContext);
}

export function A11yProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<A11ySettings>(defaultA11ySettings);

  useEffect(() => {
    const loaded = loadA11ySettings();
    setSettings(loaded);
    applyA11ySettings(loaded);

    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      const current = loadA11ySettings();
      if (current.colorScheme === 'system') {
        applyA11ySettings(current);
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const updateSettings = useCallback((partial: Partial<A11ySettings>) => {
    setSettings(prev => {
      const next = { ...prev, ...partial };
      saveA11ySettings(next);
      applyA11ySettings(next);
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(defaultA11ySettings);
    saveA11ySettings(defaultA11ySettings);
    applyA11ySettings(defaultA11ySettings);
  }, []);

  return (
    <A11yContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </A11yContext.Provider>
  );
}
