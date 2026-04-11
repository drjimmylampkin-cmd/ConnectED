'use client';

export interface A11ySettings {
  highContrast: boolean;
  fontScale: 'sm' | 'md' | 'lg' | 'xl';
  reducedMotion: boolean;
  screenReaderMode: boolean;
  colorScheme: 'light' | 'dark' | 'system';
}

export const defaultA11ySettings: A11ySettings = {
  highContrast: false,
  fontScale: 'md',
  reducedMotion: false,
  screenReaderMode: false,
  colorScheme: 'system',
};

const STORAGE_KEY = 'connected-a11y-settings';

export function loadA11ySettings(): A11ySettings {
  if (typeof window === 'undefined') return defaultA11ySettings;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...defaultA11ySettings, ...JSON.parse(stored) };
    }
  } catch {}
  return defaultA11ySettings;
}

export function saveA11ySettings(settings: A11ySettings): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function applyA11ySettings(settings: A11ySettings): void {
  if (typeof document === 'undefined') return;
  const html = document.documentElement;

  html.classList.toggle('high-contrast', settings.highContrast);

  html.classList.remove('font-scale-sm', 'font-scale-md', 'font-scale-lg', 'font-scale-xl');
  html.classList.add(`font-scale-${settings.fontScale}`);

  if (settings.reducedMotion) {
    html.style.setProperty('--motion-duration', '0ms');
  } else {
    html.style.removeProperty('--motion-duration');
  }

  if (settings.colorScheme === 'dark') {
    html.classList.add('dark');
  } else if (settings.colorScheme === 'light') {
    html.classList.remove('dark');
  }
}
