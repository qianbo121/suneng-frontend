import type { Metadata } from 'next';

import { NEWS_LIST_HERO_IMAGE } from '@/constants/news';
import { getNewsListCanonicalPath, getNewsListPageTitle } from '@/lib/news-pagination';
import { buildMetadata, buildPageTitle } from '@/lib/seo/metadata';
import { getReviewedPageCopy } from '@/lib/seo/reviewed-page-copy';
import { NEWS_SEO } from '@/lib/seo/page-data';
import type { Locale } from '@/types/site';

// Shared by the on-demand list route and the prerendered plain list pages.
export const NEWS_LIST_SEO = {
  zh: NEWS_SEO,
  en: {
    title: 'Industrial Furnace Resources | Suneng',
    description:
      'Furnace selection guides, quote-parameter checklists, retrofit resources and company updates from Suneng Industrial Furnace.',
    keywords: [
      'industrial furnace resources',
      'furnace selection',
      'heat treatment quote parameters',
      'furnace retrofit',
    ],
  },
} satisfies Record<
  Locale,
  {
    title: string;
    description: string;
    keywords: string[];
  }
>;

export function buildProjectReportListMetadata(locale: Locale): Metadata {
  const canonicalPath = `/${locale}/news?format=project-report`;
  return buildMetadata({
    title: locale === 'en' ? 'Industrial Furnace Project Reports' : '工业炉项目报道',
    description: locale === 'en'
      ? 'Site reports on industrial furnace projects by Jiangsu Suneng, including equipment, workpieces and the latest documented milestones.'
      : '查看江苏苏能工业炉项目的现场报道，了解设备、处理工件和已完成的项目阶段。',
    path: canonicalPath,
    locale,
    alternateLocales: {
      'zh-CN': '/zh/news?format=project-report',
      'en-US': '/en/news?format=project-report',
      'x-default': '/zh/news?format=project-report',
    },
  });
}

export function buildNewsListMetadata(
  locale: Locale,
  currentPage: number,
  hasActiveFilters: boolean,
): Metadata {
  const seo = NEWS_LIST_SEO[locale];
  const pageQuery = !hasActiveFilters && currentPage > 1 ? `?page=${currentPage}` : '';
  const canonicalPath = hasActiveFilters
    ? `/${locale}/news`
    : getNewsListCanonicalPath(locale, currentPage);
  const title = hasActiveFilters
    ? seo.title
    : getNewsListPageTitle(seo.title, locale, currentPage);

  const metadata = buildMetadata({
    title,
    description: seo.description,
    path: canonicalPath,
    pageKey: 'news',
    locale,
    keywords: seo.keywords,
    image: locale === 'en' ? '/images/news/en-final-20260912/news-hero.webp' : NEWS_LIST_HERO_IMAGE,
    alternateLocales:
      currentPage === 1
        ? {
            'zh-CN': '/zh/news',
            'en-US': '/en/news',
            'x-default': '/zh/news',
          }
        : { [locale === 'en' ? 'en-US' : 'zh-CN']: `/${locale}/news${pageQuery}` },
  });

  if (hasActiveFilters) {
    return { ...metadata, robots: { index: false, follow: true } } satisfies Metadata;
  }

  return metadata;
}

// The browser updates document.title itself when it switches list pages.
export function getNewsListDocumentTitles(locale: Locale, pageCount: number) {
  const { title } = NEWS_LIST_SEO[locale];
  const reviewedTitle = (page: number) => getReviewedPageCopy(
    getNewsListCanonicalPath(locale, page),
    buildPageTitle(getNewsListPageTitle(title, locale, page), locale),
    '',
  ).title;
  return {
    filteredTitle: reviewedTitle(1),
    pageTitles: Array.from({ length: pageCount }, (_, index) =>
      reviewedTitle(index + 1),
    ),
  };
}
