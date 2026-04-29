'use client';

import { useState } from 'react';
import {
  Accessibility, Eye, Type, Zap, Monitor, RotateCcw, Keyboard,
  Sun, Moon, Palette, Paintbrush, SlidersHorizontal, Check, AlertTriangle,
} from 'lucide-react';
import * as Switch from '@radix-ui/react-switch';
import * as Slider from '@radix-ui/react-slider';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { useA11y } from '@/components/accessibility/A11yProvider';
import type { ThemeName, AccentColor, CardStyle } from '@/lib/accessibility';

const fontScaleLabels = { sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra Large' };
const fontScaleValues = ['sm', 'md', 'lg', 'xl'] as const;

const themes: { id: ThemeName; label: string; desc: string; preview: { bg: string; sidebar: string; card: string; accent: string } }[] = [
  {
    id: 'classic',
    label: 'CPS Classic',
    desc: 'Clean and professional',
    preview: { bg: '#f5f6fa', sidebar: '#003087', card: '#ffffff', accent: '#003087' },
  },
  {
    id: 'neon',
    label: 'Neon Future',
    desc: 'Gaming & PlayStation style',
    preview: { bg: '#0a0a1a', sidebar: '#0a0a1e', card: '#14142866', accent: '#6366f1' },
  },
  {
    id: 'glass',
    label: 'Glass',
    desc: 'iOS-inspired frosted glass',
    preview: { bg: '#f0f2f5', sidebar: '#ffffffb8', card: '#ffffffb8', accent: '#007aff' },
  },
];

const accentColors: { id: AccentColor; label: string; color: string }[] = [
  { id: 'blue', label: 'CPS Blue', color: '#003087' },
  { id: 'purple', label: 'Purple', color: '#7c3aed' },
  { id: 'teal', label: 'Teal', color: '#0d9488' },
  { id: 'rose', label: 'Rose', color: '#e11d48' },
  { id: 'amber', label: 'Amber', color: '#d97706' },
  { id: 'emerald', label: 'Emerald', color: '#059669' },
];

const cardStyles: { id: CardStyle; label: string; desc: string }[] = [
  { id: 'flat', label: 'Flat', desc: 'No shadow' },
  { id: 'elevated', label: 'Elevated', desc: 'Subtle shadow' },
  { id: 'glass', label: 'Frosted', desc: 'Glass blur' },
];

export default function AccessibilityHub() {
  const { settings, updateSettings, resetSettings } = useA11y();
  const [confirmingReset, setConfirmingReset] = useState(false);

  const fontScaleIndex = fontScaleValues.indexOf(settings.fontScale);

  const isDark = settings.colorScheme === 'dark' || (settings.colorScheme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">
      <section aria-labelledby="a11y-heading">
        <h1 id="a11y-heading" className="text-xl md:text-2xl font-bold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
          <Accessibility className="w-6 h-6" style={{ color: 'var(--accent)' }} aria-hidden="true" />
          Accessibility Hub
        </h1>
        <p className="text-sm mt-0.5" style={{ color: 'var(--t-text-secondary)' }}>Customize your experience. Settings are saved automatically.</p>
      </section>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Palette className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Theme
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-3 block" style={{ color: 'var(--t-text)' }}>Choose a theme</label>
            <div className="grid grid-cols-3 gap-3" role="radiogroup" aria-label="Theme selection">
              {themes.map(theme => (
                <button
                  key={theme.id}
                  onClick={() => updateSettings({ theme: theme.id })}
                  role="radio"
                  aria-checked={settings.theme === theme.id}
                  className="relative rounded-xl p-1 transition-all"
                  style={{
                    border: settings.theme === theme.id ? '2px solid var(--accent)' : '2px solid var(--t-border)',
                    boxShadow: settings.theme === theme.id ? 'var(--accent-glow)' : undefined,
                  }}
                >
                  <div className="rounded-lg overflow-hidden h-20 relative" style={{ background: theme.preview.bg }}>
                    <div className="absolute left-0 top-0 bottom-0 w-5 rounded-l-lg" style={{ background: theme.preview.sidebar }} />
                    <div className="absolute left-7 top-2 right-2 h-4 rounded" style={{ background: theme.preview.card, border: '1px solid rgba(0,0,0,0.05)' }} />
                    <div className="absolute left-7 top-8 right-2 h-4 rounded" style={{ background: theme.preview.card, border: '1px solid rgba(0,0,0,0.05)' }} />
                    <div className="absolute left-7 bottom-2 w-6 h-1.5 rounded-full" style={{ background: theme.preview.accent }} />
                  </div>
                  <div className="mt-1.5 pb-1 text-center">
                    <div className="text-xs font-semibold" style={{ color: 'var(--t-text)' }}>{theme.label}</div>
                    <div className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{theme.desc}</div>
                  </div>
                  {settings.theme === theme.id && (
                    <div className="absolute top-2 right-2 w-5 h-5 rounded-full flex items-center justify-center text-white" style={{ background: 'var(--accent)' }}>
                      <Check className="w-3 h-3" />
                    </div>
                  )}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-3 block" style={{ color: 'var(--t-text)' }}>Color Scheme</label>
            <div className="flex gap-2">
              <button
                onClick={() => updateSettings({ colorScheme: 'light' })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1"
                style={{
                  background: settings.colorScheme === 'light' ? 'var(--accent)' : 'var(--t-surface-alt)',
                  color: settings.colorScheme === 'light' ? '#ffffff' : 'var(--t-text-secondary)',
                  border: `1px solid ${settings.colorScheme === 'light' ? 'var(--accent)' : 'var(--t-border)'}`,
                }}
              >
                <Sun className="w-4 h-4" /> Light
              </button>
              <button
                onClick={() => updateSettings({ colorScheme: 'dark' })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1"
                style={{
                  background: settings.colorScheme === 'dark' ? 'var(--accent)' : 'var(--t-surface-alt)',
                  color: settings.colorScheme === 'dark' ? '#ffffff' : 'var(--t-text-secondary)',
                  border: `1px solid ${settings.colorScheme === 'dark' ? 'var(--accent)' : 'var(--t-border)'}`,
                }}
              >
                <Moon className="w-4 h-4" /> Dark
              </button>
              <button
                onClick={() => updateSettings({ colorScheme: 'system' })}
                className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all flex-1"
                style={{
                  background: settings.colorScheme === 'system' ? 'var(--accent)' : 'var(--t-surface-alt)',
                  color: settings.colorScheme === 'system' ? '#ffffff' : 'var(--t-text-secondary)',
                  border: `1px solid ${settings.colorScheme === 'system' ? 'var(--accent)' : 'var(--t-border)'}`,
                }}
              >
                <Monitor className="w-4 h-4" /> System
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Paintbrush className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Customization
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <label className="text-sm font-medium mb-3 block" style={{ color: 'var(--t-text)' }}>Accent Color</label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Accent color">
              {accentColors.map(ac => (
                <button
                  key={ac.id}
                  onClick={() => updateSettings({ accentColor: ac.id })}
                  role="radio"
                  aria-checked={settings.accentColor === ac.id}
                  aria-label={ac.label}
                  className="relative w-10 h-10 rounded-full transition-all flex items-center justify-center"
                  style={{
                    background: ac.color,
                    boxShadow: settings.accentColor === ac.id ? `0 0 0 3px var(--t-surface), 0 0 0 5px ${ac.color}` : undefined,
                  }}
                >
                  {settings.accentColor === ac.id && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium mb-3 block" style={{ color: 'var(--t-text)' }}>Card Style</label>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Card style">
              {cardStyles.map(cs => (
                <button
                  key={cs.id}
                  onClick={() => updateSettings({ cardStyle: cs.id })}
                  role="radio"
                  aria-checked={settings.cardStyle === cs.id}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-center transition-all"
                  style={{
                    background: settings.cardStyle === cs.id ? 'var(--accent)' : 'var(--t-surface-alt)',
                    color: settings.cardStyle === cs.id ? '#ffffff' : 'var(--t-text-secondary)',
                    border: `1px solid ${settings.cardStyle === cs.id ? 'var(--accent)' : 'var(--t-border)'}`,
                  }}
                >
                  <div className="font-semibold">{cs.label}</div>
                  <div className="text-[10px] mt-0.5" style={{ opacity: 0.8 }}>{cs.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <SlidersHorizontal className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              Sidebar Opacity: {settings.sidebarOpacity}%
            </label>
            <p className="text-xs mt-0.5 mb-3" style={{ color: 'var(--t-text-muted)' }}>Adjust sidebar transparency</p>
            <Slider.Root
              value={[settings.sidebarOpacity]}
              min={50}
              max={100}
              step={5}
              onValueChange={([v]) => updateSettings({ sidebarOpacity: v })}
              className="relative flex items-center w-full h-5"
              aria-label="Sidebar opacity"
            >
              <Slider.Track className="h-2 flex-1 rounded-full relative" style={{ background: 'var(--t-progress-bg)' }}>
                <Slider.Range className="absolute h-full rounded-full" style={{ background: 'var(--accent)' }} />
              </Slider.Track>
              <Slider.Thumb className="block w-5 h-5 rounded-full shadow-md focus:outline-none focus:ring-2" style={{ background: 'var(--t-surface)', border: '2px solid var(--accent)' }} />
            </Slider.Root>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Eye className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Visual Settings
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="high-contrast" className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>High Contrast Mode</label>
              <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>Increase contrast for better visibility</p>
            </div>
            <Switch.Root
              id="high-contrast"
              checked={settings.highContrast}
              onCheckedChange={v => updateSettings({ highContrast: v })}
              className="w-11 h-6 rounded-full transition-colors relative"
              style={{ background: settings.highContrast ? 'var(--accent)' : 'var(--t-progress-bg)' }}
            >
              <Switch.Thumb className="block w-5 h-5 rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" style={{ background: 'var(--t-surface)' }} />
            </Switch.Root>
          </div>

          <div>
            <label className="text-sm font-medium flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
              <Type className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
              Font Size: {fontScaleLabels[settings.fontScale]}
            </label>
            <p className="text-xs mt-0.5 mb-3" style={{ color: 'var(--t-text-muted)' }}>Adjust text size across the application</p>
            <Slider.Root
              value={[fontScaleIndex]}
              min={0}
              max={3}
              step={1}
              onValueChange={([v]) => updateSettings({ fontScale: fontScaleValues[v] })}
              className="relative flex items-center w-full h-5"
              aria-label="Font size"
            >
              <Slider.Track className="h-2 flex-1 rounded-full relative" style={{ background: 'var(--t-progress-bg)' }}>
                <Slider.Range className="absolute h-full rounded-full" style={{ background: 'var(--accent)' }} />
              </Slider.Track>
              <Slider.Thumb className="block w-5 h-5 rounded-full shadow-md focus:outline-none focus:ring-2" style={{ background: 'var(--t-surface)', border: '2px solid var(--accent)' }} />
            </Slider.Root>
            <div className="flex justify-between mt-1">
              {fontScaleValues.map(v => (
                <span key={v} className="text-[10px]" style={{ color: 'var(--t-text-muted)' }}>{fontScaleLabels[v]}</span>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Zap className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Motion & Interaction
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="reduce-motion" className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>Reduce Motion</label>
              <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>Minimize animations and transitions</p>
            </div>
            <Switch.Root
              id="reduce-motion"
              checked={settings.reducedMotion}
              onCheckedChange={v => updateSettings({ reducedMotion: v })}
              className="w-11 h-6 rounded-full transition-colors relative"
              style={{ background: settings.reducedMotion ? 'var(--accent)' : 'var(--t-progress-bg)' }}
            >
              <Switch.Thumb className="block w-5 h-5 rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" style={{ background: 'var(--t-surface)' }} />
            </Switch.Root>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="sr-mode" className="text-sm font-medium" style={{ color: 'var(--t-text)' }}>Screen Reader Optimized</label>
              <p className="text-xs mt-0.5" style={{ color: 'var(--t-text-muted)' }}>Enhance ARIA labels and landmarks</p>
            </div>
            <Switch.Root
              id="sr-mode"
              checked={settings.screenReaderMode}
              onCheckedChange={v => updateSettings({ screenReaderMode: v })}
              className="w-11 h-6 rounded-full transition-colors relative"
              style={{ background: settings.screenReaderMode ? 'var(--accent)' : 'var(--t-progress-bg)' }}
            >
              <Switch.Thumb className="block w-5 h-5 rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" style={{ background: 'var(--t-surface)' }} />
            </Switch.Root>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold flex items-center gap-2" style={{ color: 'var(--t-text)' }}>
            <Keyboard className="w-4 h-4" style={{ color: 'var(--accent)' }} aria-hidden="true" />
            Keyboard Navigation Guide
          </h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            {[
              { key: 'Tab', desc: 'Move focus to next interactive element' },
              { key: 'Shift + Tab', desc: 'Move focus to previous element' },
              { key: 'Enter / Space', desc: 'Activate focused button or link' },
              { key: 'Escape', desc: 'Close modal or dropdown' },
              { key: 'Arrow Keys', desc: 'Navigate within tabs, menus, and sliders' },
            ].map(item => (
              <div key={item.key} className="flex items-center gap-3">
                <kbd className="px-2 py-1 rounded text-xs font-mono" style={{ background: 'var(--t-kbd-bg)', border: '1px solid var(--t-kbd-border)', color: 'var(--t-text-secondary)' }}>{item.key}</kbd>
                <span style={{ color: 'var(--t-text-secondary)' }}>{item.desc}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center">
        {!confirmingReset ? (
          <button
            onClick={() => setConfirmingReset(true)}
            className="flex items-center gap-2 px-6 py-2.5 text-sm rounded-lg transition-colors"
            style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'var(--t-hover-bg)')}
            onMouseLeave={e => (e.currentTarget.style.background = '')}
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            Reset to Defaults
          </button>
        ) : (
          <div
            className="flex items-center gap-3 px-5 py-3 rounded-xl text-sm"
            style={{ background: 'var(--sem-warning-bg)', border: '1px solid var(--sem-warning-text)', color: 'var(--sem-warning-text)' }}
            role="alert"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span style={{ color: 'var(--t-text)' }}>Reset all settings to defaults?</span>
            <button
              onClick={() => { resetSettings(); setConfirmingReset(false); }}
              className="px-3 py-1 text-white rounded-lg text-xs font-semibold transition-colors"
              style={{ background: 'var(--sem-warning-text)' }}
            >
              Yes, reset
            </button>
            <button
              onClick={() => setConfirmingReset(false)}
              className="px-3 py-1 rounded-lg text-xs font-semibold transition-colors"
              style={{ border: '1px solid var(--t-border)', color: 'var(--t-text-secondary)' }}
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
