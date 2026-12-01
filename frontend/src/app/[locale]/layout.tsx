import { ReactNode } from 'react';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';

import { JsonLd } from '@/components/JsonLd';
import { WebsiteReadingTracker } from '@/components/analytics/WebsiteReadingTracker';
import { PageLoadingBoundary } from '@/components/common/PageLoadingBoundary';
import { FloatToolbar } from '@/components/layout/FloatToolbar';
import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { BaiduAnalytics } from '@/components/seo/BaiduAnalytics';
import { routing } from '@/i18n/routing';
import { getOrganizationJsonLd, getWebsiteJsonLd } from '@/lib/seo/jsonld';
import { getSharingDefaults } from '@/lib/seo/metadata';
import type { Locale } from '@/types/site';

type LocaleLayoutProps = {
  children: ReactNode;
  params: Promise<{
    locale: string;
  }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: Pick<LocaleLayoutProps, 'params'>) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  return getSharingDefaults(locale);
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages({ locale });
  const currentLocale = locale as Locale;
  const htmlLang = locale === 'en' ? 'en-US' : 'zh-CN';

  return (
    <html lang={htmlLang} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <WebsiteReadingTracker />
          <div className="min-h-screen bg-white pb-[calc(64px+env(safe-area-inset-bottom))] text-neutral-900 xl:pb-0">
            <Header locale={locale} />
            <div id="site-page-content">
              <main className="min-h-[calc(100vh-520px)] bg-white">
                <PageLoadingBoundary locale={currentLocale}>{children}</PageLoadingBoundary>
              </main>
              <Footer locale={locale} />
              <FloatToolbar locale={locale} />
            </div>
          </div>
        </NextIntlClientProvider>
        <JsonLd id="organization-jsonld" data={getOrganizationJsonLd(currentLocale)} />
        <JsonLd id="website-jsonld" data={getWebsiteJsonLd(currentLocale)} />
        <BaiduAnalytics />
      </body>
    </html>
  );
}
