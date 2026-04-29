import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { A11yProvider } from '@/components/accessibility/A11yProvider';
import { Sidebar } from '@/components/layout/Sidebar';
import { SessionProvider } from '@/components/auth/SessionProvider';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { isRtl } from '@/lib/i18n/config';
import './globals.css';

export const metadata: Metadata = {
  title: 'ConnectED — Chicago Public Schools LMS',
  description: 'Learning Management System for Chicago Public Schools',
  manifest: '/manifest.json',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#003087',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();
  const dir = isRtl(locale) ? 'rtl' : 'ltr';

  return (
    <html lang={locale} dir={dir} className="font-scale-md">
      <head>
        <link rel="icon" href="/favicon.ico" />
      </head>
      <body>
        <NextIntlClientProvider messages={messages}>
          <SessionProvider>
          <A11yProvider>
            <a href="#main-content" className="skip-link">
              Skip to main content
            </a>
            <a href="#main-nav" className="skip-link">
              Skip to navigation
            </a>
            <div className="flex h-screen overflow-hidden">
              <Sidebar locale={locale} />
              <main id="main-content" className="flex-1 overflow-y-auto pt-14 lg:pt-0" tabIndex={-1} role="main">
                <ErrorBoundary>
                  {children}
                </ErrorBoundary>
              </main>
            </div>
          </A11yProvider>
          </SessionProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
