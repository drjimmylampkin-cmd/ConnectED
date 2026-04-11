'use client';

import {
  Accessibility, Eye, Type, Zap, Monitor, RotateCcw, Keyboard,
} from 'lucide-react';
import * as Switch from '@radix-ui/react-switch';
import * as Slider from '@radix-ui/react-slider';
import { Card, CardHeader, CardContent } from '@/components/ui/Card';
import { useA11y } from '@/components/accessibility/A11yProvider';

const fontScaleLabels = { sm: 'Small', md: 'Medium', lg: 'Large', xl: 'Extra Large' };
const fontScaleValues = ['sm', 'md', 'lg', 'xl'] as const;

export default function AccessibilityHub() {
  const { settings, updateSettings, resetSettings } = useA11y();

  const fontScaleIndex = fontScaleValues.indexOf(settings.fontScale);

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5">
      <section aria-labelledby="a11y-heading">
        <h1 id="a11y-heading" className="text-xl md:text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Accessibility className="w-6 h-6 text-cps-blue" aria-hidden="true" />
          Accessibility Hub
        </h1>
        <p className="text-gray-500 text-sm mt-0.5">Customize your experience. Settings are saved automatically.</p>
      </section>

      <Card>
        <CardHeader>
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Eye className="w-4 h-4 text-cps-blue" aria-hidden="true" />
            Visual Settings
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="high-contrast" className="text-sm font-medium text-gray-900">High Contrast Mode</label>
              <p className="text-xs text-gray-500 mt-0.5">Increase contrast for better visibility</p>
            </div>
            <Switch.Root
              id="high-contrast"
              checked={settings.highContrast}
              onCheckedChange={v => updateSettings({ highContrast: v })}
              className="w-11 h-6 rounded-full bg-gray-200 data-[state=checked]:bg-cps-blue transition-colors relative"
            >
              <Switch.Thumb className="block w-5 h-5 bg-white rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-900 flex items-center gap-2">
              <Type className="w-4 h-4 text-cps-blue" aria-hidden="true" />
              Font Size: {fontScaleLabels[settings.fontScale]}
            </label>
            <p className="text-xs text-gray-500 mt-0.5 mb-3">Adjust text size across the application</p>
            <Slider.Root
              value={[fontScaleIndex]}
              min={0}
              max={3}
              step={1}
              onValueChange={([v]) => updateSettings({ fontScale: fontScaleValues[v] })}
              className="relative flex items-center w-full h-5"
              aria-label="Font size"
            >
              <Slider.Track className="h-2 flex-1 bg-gray-200 rounded-full relative">
                <Slider.Range className="absolute h-full bg-cps-blue rounded-full" />
              </Slider.Track>
              <Slider.Thumb className="block w-5 h-5 bg-white border-2 border-cps-blue rounded-full shadow-md focus:outline-none focus:ring-2 focus:ring-cps-blue/30" />
            </Slider.Root>
            <div className="flex justify-between mt-1">
              {fontScaleValues.map(v => (
                <span key={v} className="text-[10px] text-gray-400">{fontScaleLabels[v]}</span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900">Color Scheme</label>
              <p className="text-xs text-gray-500 mt-0.5">Choose light, dark, or follow system</p>
            </div>
            <div className="flex gap-1 bg-gray-100 rounded-lg p-0.5" role="radiogroup" aria-label="Color scheme">
              {(['light', 'dark', 'system'] as const).map(scheme => (
                <button
                  key={scheme}
                  onClick={() => updateSettings({ colorScheme: scheme })}
                  role="radio"
                  aria-checked={settings.colorScheme === scheme}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-all ${
                    settings.colorScheme === scheme ? 'bg-white shadow-sm text-cps-blue' : 'text-gray-500'
                  }`}
                >
                  {scheme}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Zap className="w-4 h-4 text-cps-blue" aria-hidden="true" />
            Motion & Interaction
          </h2>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="reduce-motion" className="text-sm font-medium text-gray-900">Reduce Motion</label>
              <p className="text-xs text-gray-500 mt-0.5">Minimize animations and transitions</p>
            </div>
            <Switch.Root
              id="reduce-motion"
              checked={settings.reducedMotion}
              onCheckedChange={v => updateSettings({ reducedMotion: v })}
              className="w-11 h-6 rounded-full bg-gray-200 data-[state=checked]:bg-cps-blue transition-colors relative"
            >
              <Switch.Thumb className="block w-5 h-5 bg-white rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label htmlFor="sr-mode" className="text-sm font-medium text-gray-900">Screen Reader Optimized</label>
              <p className="text-xs text-gray-500 mt-0.5">Enhance ARIA labels and landmarks</p>
            </div>
            <Switch.Root
              id="sr-mode"
              checked={settings.screenReaderMode}
              onCheckedChange={v => updateSettings({ screenReaderMode: v })}
              className="w-11 h-6 rounded-full bg-gray-200 data-[state=checked]:bg-cps-blue transition-colors relative"
            >
              <Switch.Thumb className="block w-5 h-5 bg-white rounded-full shadow-sm transition-transform translate-x-0.5 data-[state=checked]:translate-x-[22px]" />
            </Switch.Root>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="font-semibold text-gray-900 flex items-center gap-2">
            <Keyboard className="w-4 h-4 text-cps-blue" aria-hidden="true" />
            Keyboard Navigation Guide
          </h2>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div className="flex items-center gap-3">
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs font-mono text-gray-700">Tab</kbd>
              <span className="text-gray-600">Move focus to next interactive element</span>
            </div>
            <div className="flex items-center gap-3">
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs font-mono text-gray-700">Shift + Tab</kbd>
              <span className="text-gray-600">Move focus to previous element</span>
            </div>
            <div className="flex items-center gap-3">
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs font-mono text-gray-700">Enter / Space</kbd>
              <span className="text-gray-600">Activate focused button or link</span>
            </div>
            <div className="flex items-center gap-3">
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs font-mono text-gray-700">Escape</kbd>
              <span className="text-gray-600">Close modal or dropdown</span>
            </div>
            <div className="flex items-center gap-3">
              <kbd className="px-2 py-1 bg-gray-100 border border-gray-200 rounded text-xs font-mono text-gray-700">Arrow Keys</kbd>
              <span className="text-gray-600">Navigate within tabs, menus, and sliders</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-center">
        <button
          onClick={resetSettings}
          className="flex items-center gap-2 px-6 py-2.5 text-sm border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Reset to Defaults
        </button>
      </div>
    </div>
  );
}
