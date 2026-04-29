'use client';

import * as Select from '@radix-ui/react-select';
import { Globe, ChevronDown, Check } from 'lucide-react';
import { locales, localeNames, isRtl, type Locale } from '@/lib/i18n/config';
import { useRouter } from 'next/navigation';

export function LanguageSelector({ currentLocale }: { currentLocale: string }) {
  const router = useRouter();

  function handleChange(value: string) {
    document.cookie = `locale=${encodeURIComponent(value)};path=/;max-age=31536000;SameSite=Lax`;
    if (isRtl(value)) {
      document.documentElement.dir = 'rtl';
    } else {
      document.documentElement.dir = 'ltr';
    }
    router.refresh();
  }

  return (
    <Select.Root value={currentLocale} onValueChange={handleChange}>
      <Select.Trigger
        className="inline-flex items-center gap-1.5 px-2 py-1.5 text-xs rounded-lg border border-gray-200 hover:border-gray-300 bg-white text-gray-600 focus:outline-none focus:ring-2 focus:ring-cps-blue/20"
        aria-label="Select language"
      >
        <Globe className="w-3.5 h-3.5" />
        <Select.Value />
        <ChevronDown className="w-3 h-3" />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content className="bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-50" position="popper" sideOffset={4}>
          <Select.Viewport className="p-1">
            {locales.map(locale => (
              <Select.Item
                key={locale}
                value={locale}
                className="flex items-center gap-2 px-3 py-2 text-sm rounded-md cursor-pointer outline-none hover:bg-gray-50 focus:bg-gray-50 data-[highlighted]:bg-gray-50"
              >
                <Select.ItemIndicator><Check className="w-3 h-3 text-cps-blue" /></Select.ItemIndicator>
                <Select.ItemText>{localeNames[locale as Locale]}</Select.ItemText>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
