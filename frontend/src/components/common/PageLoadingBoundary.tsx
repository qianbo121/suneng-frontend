'use client';

import { Suspense, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';

import { LoadingFeedback } from '@/components/common/LoadingFeedback';
import { isReadableFixedPage } from '@/lib/fixed-page-publication';
import { PUBLIC_CASE_SLUGS, PUBLIC_ENGLISH_CASE_SLUGS } from '@/lib/cases/public-case-allowlist';
import type { Locale } from '@/types/site';

export function PageLoadingBoundary({ children, locale }: { children: ReactNode; locale: Locale }) {
  const pathname = usePathname();
  const pagePath = pathname?.replace(/\/+$/, '') ?? '';
  const infographicDetail = /^\/(?:zh|en)\/infographics\/[^/]+$/.test(pagePath);

  // Batch 1.2: match the product page itself, never nested inquiry tools.
  // Product existence and publication remain the page's responsibility.
  const productDetail = /^\/(?:zh|en)\/products\/detail\/[^/]+$/.test(pagePath);

  // Historical redirects retain their initial response, without listing them in the sitemap.
  const legacyInformationPage = /^\/(?:zh|en)\/(?:contact|partner|strength(?:\/honors)?)$/.test(pagePath);
  const caseRoute = pagePath.match(/^\/(zh|en)\/case(?:\/([^/]+))?$/);
  const publicCases = caseRoute?.[1] === 'en' ? PUBLIC_ENGLISH_CASE_SLUGS : PUBLIC_CASE_SLUGS;
  const publishedCase = !!caseRoute && (caseRoute[2] ? publicCases.has(caseRoute[2]) : publicCases.size > 0);

  // Keep home pages, article bodies and ordinary list entry links readable.
  // Search/filter lists retain their own (list)/loading boundary; plain lists
  // may reach this layout through the internal news-prerendered rewrite.
  // Published inquiry and the listed English pages expose their text on first response.
  if (pathname && (
    /^\/(?:zh|en)\/?$/.test(pathname)
    || productDetail
    || isReadableFixedPage(pagePath)
    || legacyInformationPage
    || publishedCase
    || /^\/(?:zh|en)\/news\/[^/]+\/?$/.test(pathname)
    || /^\/(?:zh|en)\/news\/?$/.test(pathname)
    || /^\/(?:zh|en)\/news-prerendered\/(?:[1-9]\d*|infographics)\/?$/.test(pathname)
  )) return children;

  return (
    <Suspense fallback={<LoadingFeedback locale={locale} variant={infographicDetail ? 'article-skeleton' : undefined} />}>
      {children}
    </Suspense>
  );
}
