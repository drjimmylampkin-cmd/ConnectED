'use client';

export type ThemeName =
  // Original
  | 'classic' | 'neon' | 'glass'
  // Academic / Traditional
  | 'classic-campus' | 'scholarly-minimal' | 'library-inspired'
  // Modern / Tech-Focused
  | 'digital-future' | 'stem-lab' | 'startup-classroom'
  // Student-Friendly / Fun
  | 'bright-playful' | 'gamified-learning' | 'cartoon'
  // Calm / Focus-Oriented
  | 'nature' | 'zen' | 'pastel'
  // Cultural / Identity-Based
  | 'local-heritage' | 'global-classroom' | 'language-learning'
  // Gamified / Interactive
  | 'quest' | 'leaderboard' | 'adventure-map';
export type CardStyle = 'flat' | 'elevated' | 'glass';
export type AccentColor = 'blue' | 'purple' | 'teal' | 'rose' | 'amber' | 'emerald';

export interface A11ySettings {
  highContrast: boolean;
  fontScale: 'sm' | 'md' | 'lg' | 'xl';
  reducedMotion: boolean;
  screenReaderMode: boolean;
  colorScheme: 'light' | 'dark' | 'system';
  theme: ThemeName;
  accentColor: AccentColor;
  cardStyle: CardStyle;
  sidebarOpacity: number;
}

export const defaultA11ySettings: A11ySettings = {
  highContrast: false,
  fontScale: 'md',
  reducedMotion: false,
  screenReaderMode: false,
  colorScheme: 'system',
  theme: 'classic',
  accentColor: 'blue',
  cardStyle: 'elevated',
  sidebarOpacity: 100,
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

const accentMap: Record<AccentColor, { accent: string; accentHover: string; accentLight: string; accentGlow: string }> = {
  blue:    { accent: '#003087', accentHover: '#001f5c', accentLight: '#e0e7ff', accentGlow: '0 0 20px rgba(0,48,135,0.4)' },
  purple:  { accent: '#7c3aed', accentHover: '#6d28d9', accentLight: '#ede9fe', accentGlow: '0 0 20px rgba(124,58,237,0.4)' },
  teal:    { accent: '#0d9488', accentHover: '#0f766e', accentLight: '#ccfbf1', accentGlow: '0 0 20px rgba(13,148,136,0.4)' },
  rose:    { accent: '#e11d48', accentHover: '#be123c', accentLight: '#ffe4e6', accentGlow: '0 0 20px rgba(225,29,72,0.4)' },
  amber:   { accent: '#d97706', accentHover: '#b45309', accentLight: '#fef3c7', accentGlow: '0 0 20px rgba(217,119,6,0.4)' },
  emerald: { accent: '#059669', accentHover: '#047857', accentLight: '#d1fae5', accentGlow: '0 0 20px rgba(5,150,105,0.4)' },
};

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

  const prefersDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const isDark = settings.colorScheme === 'dark' || (settings.colorScheme === 'system' && prefersDark);
  html.classList.toggle('dark', isDark);

  html.classList.remove(
    'theme-classic', 'theme-neon', 'theme-glass',
    'theme-classic-campus', 'theme-scholarly-minimal', 'theme-library-inspired',
    'theme-digital-future', 'theme-stem-lab', 'theme-startup-classroom',
    'theme-bright-playful', 'theme-gamified-learning', 'theme-cartoon',
    'theme-nature', 'theme-zen', 'theme-pastel',
    'theme-local-heritage', 'theme-global-classroom', 'theme-language-learning',
    'theme-quest', 'theme-leaderboard', 'theme-adventure-map',
  );
  html.classList.add(`theme-${settings.theme}`);

  html.classList.remove('card-flat', 'card-elevated', 'card-glass');
  html.classList.add(`card-${settings.cardStyle}`);

  const colors = accentMap[settings.accentColor];
  html.style.setProperty('--accent', colors.accent);
  html.style.setProperty('--accent-hover', colors.accentHover);
  html.style.setProperty('--accent-light', colors.accentLight);
  html.style.setProperty('--accent-glow', colors.accentGlow);

  html.style.setProperty('--sidebar-opacity', `${settings.sidebarOpacity / 100}`);
}
