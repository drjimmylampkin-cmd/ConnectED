import { getRequestConfig } from 'next-intl/server';
import { cookies } from 'next/headers';
import { locales } from '@/lib/i18n/config';

export default getRequestConfig(async () => {
  const cookieStore = await cookies();
  const raw = cookieStore.get('locale')?.value ?? 'en';
  const locale = (locales as ReadonlyArray<string>).includes(raw) ? raw : 'en';

  return {
    locale,
    messages: (await import(`@/messages/${locale}.json`)).default,
  };
});
