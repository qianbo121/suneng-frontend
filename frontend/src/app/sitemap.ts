import { bilingualInfographicSlugs, chineseOnlyInfographicSlugs } from '@/lib/news-content-type';
import { reviewedNewsImage } from '@/lib/news-display-revisions';
import { isWithdrawnTechnicalPath } from '@/lib/publication-scope';
import { getEnglishCases } from '@/lib/cases/english';
import { englishSolutions } from '@/lib/english-solutions';
import { unstable_cache } from 'next/cache';
import { getPublicCases } from '@/lib/cases/server';
import type { MetadataRoute } from 'next';

import { publicPathExists } from '@/lib/seo/config';
import { absoluteUrl } from '@/lib/seo/metadata';
import { getVerifiedSitemapLastModified } from '@/lib/seo/verified-sitemap-revisions';
import { isIndexableChineseInfographic, newChineseArticleSlugs } from '@/lib/seo/mesh-infographic-indexing';
import { getAllNewsForDecisionCenter } from '@/lib/api/news';
import { getReviewedEnglishNewsCover } from '@/lib/english-news-presentation';
import { getNewsContentModifiedTime } from '@/lib/news-dates';
import { approvedProcurementPages } from '@/lib/approved-procurement-pages';
import { filterCanonicalNewsItems, hasPublishableEnglishNews } from '@/lib/news-routing';
import { STATIC_PRODUCTS } from '@/constants/static-products';
import { heatTreatmentLines } from '@/lib/heat-treatment-lines';
import { getEnglishProductionLine } from '@/lib/english-production-lines';
import { shovelGalleryImages } from '@/lib/shovel-furnace-configurations';
import { additionalFurnaces } from '@/lib/additional-furnaces';
import {
  FURNACE_ENERGY_CONVERSION_HEAT_RECOVERY_SEO,
  FURNACE_CONTROL_SYSTEM_UPGRADE_SEO,
  FURNACE_LINING_RENOVATION_GUIDE_SEO,
  FURNACE_RESTART_RELOCATION_REMANUFACTURING_SEO,
  FURNACE_RENOVATION_RISK_CYCLE_GUIDE_SEO,
  FURNACE_RENOVATION_OVERHAUL_SEO,
  INDUSTRIAL_FURNACE_QUOTE_PARAMS_SEO,
  OLD_HEAT_TREATMENT_FURNACE_REPAIR_OR_REPLACE_SEO,
  PRODUCT_DETAIL_SEO,
  TEMPERATURE_UNIFORMITY_REMEDIATION_SEO,
} from '@/lib/seo/page-data';
import { Locale } from '@/types/site';

const beijingCalendarDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit',
});
const sitemapLocales: Locale[] = ['zh', 'en'];
const zhOnlyLocales: Locale[] = ['zh'];
const bilingualInfographicPaths = bilingualInfographicSlugs.map((slug) => `/infographics/${slug}`);
const englishStaticPaths = new Set([
  ...bilingualInfographicPaths,
  '/inquiry',
  '/case',
  '/',
  '/solutions',
  '/products',
  '/products/detail/fastener-quench-temper-line/cqi-9',
  '/service',
  '/service/installation-after-sales',
  '/service/furnace-relocation-restart',
  '/service/selection-retrofit-guide',
  '/news',
  '/about',
]);

type SitemapEntry = MetadataRoute.Sitemap[number];

// Fetch after the backend is available, never while building the image.
// Cache only a complete article list; a failed refresh preserves the prior list.
export const dynamic = 'force-dynamic';
const getCompleteSitemapNews = unstable_cache(
  async () => {
    const result = await getAllNewsForDecisionCenter();
    if (result.error || !result.data)
      throw new Error(
        `Cannot generate a complete sitemap: ${result.error || 'empty upstream response'}`,
      );
    return result;
  },
  ['complete-sitemap-news-bilingual-v4-content-review-20260912'],
  { revalidate: 300 },
);

function localizedPath(locale: Locale, path: string) {
  if (path === '/') return `/${locale}`;
  return `/${locale}${path.startsWith('/') ? path : `/${path}`}`;
}

function languageCode(locale: Locale) {
  return locale === 'en' ? 'en-US' : 'zh-CN';
}

function routeAlternates(path: string, locales: Locale[]) {
  return {
    languages: {
      ...Object.fromEntries(
        locales.map((locale) => [languageCode(locale), absoluteUrl(localizedPath(locale, path))]),
      ),
      'x-default': absoluteUrl(localizedPath('zh', path)),
    },
  };
}

function safeLastModified(value?: string | Date) {
  if (!value) return undefined;

  const date = new Date(value);
  const now = new Date();

  if (Number.isNaN(date.getTime()) || date > now) return undefined;
  return date;
}

function route(url: string, options: Omit<SitemapEntry, 'url'>): SitemapEntry {
  const { lastModified, ...rest } = options;
  const verifiedDay = getVerifiedSitemapLastModified(url);
  const contentDate = safeLastModified(lastModified);
  const validDate = contentDate && (!verifiedDay || contentDate.toISOString().slice(0, 10) > verifiedDay)
    ? contentDate
    : verifiedDay;
  return {
    url: absoluteUrl(url),
    ...rest,
    ...(validDate ? { lastModified: validDate } : {}),
  };
}

function collectChineseInfographicRoutes(): MetadataRoute.Sitemap {
  return chineseOnlyInfographicSlugs.filter(isIndexableChineseInfographic).map((slug) => {
    const path = `/infographics/${slug}`;
    return route(localizedPath('zh', path), {
      changeFrequency: 'monthly', priority: 0.6,
      alternates: routeAlternates(path, zhOnlyLocales),
    });
  });
}

function collectStaticRoutes(): MetadataRoute.Sitemap {
  // The bare root '/' 308-redirects to '/zh', so listing it alongside '/zh'
  // is a redirect-source duplicate that search engines drop. '/zh' (emitted by
  // the staticPaths loop below from path '/') is the canonical home.
  const routes: MetadataRoute.Sitemap = [];

  const staticPaths: Array<{
    path: string;
    changeFrequency: SitemapEntry['changeFrequency'];
    priority: number;
    lastModified?: string;
    lastModifiedLocales?: Locale[];
  }> = [
    {
      path: '/',
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...bilingualInfographicPaths.map((path) => ({ path, changeFrequency: 'monthly' as const, priority: 0.6 })),
    { path: '/products', changeFrequency: 'weekly', priority: 0.9 },
    {
      path: '/products/detail/fastener-quench-temper-line/cqi-9',
      changeFrequency: 'monthly',
      priority: 0.65,
      lastModified: '2026-11-14T11:24:12Z',
      lastModifiedLocales: sitemapLocales,
    },
    { path: '/solutions', changeFrequency: 'monthly', priority: 0.84 },
    { path: '/service', changeFrequency: 'monthly', priority: 0.75 },
    { path: '/service/selection-retrofit-guide', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/service/installation-after-sales', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/service/furnace-relocation-restart', changeFrequency: 'monthly', priority: 0.7 },
    { path: '/case', changeFrequency: 'monthly', priority: 0.76 },
    { path: '/news', changeFrequency: 'weekly', priority: 0.7 },
    { path: '/inquiry', changeFrequency: 'monthly', priority: 0.55 },
    // Partner, honors and contact routes redirect to sections of /about.
    // Keep only the canonical page in the sitemap; legacy redirects remain available.
    {
      path: '/about',
      changeFrequency: 'monthly',
      priority: 0.6,
    },
  ];

  for (const item of staticPaths) {
    const locales = englishStaticPaths.has(item.path) ? sitemapLocales : zhOnlyLocales;
    for (const locale of locales) {
      routes.push(
        route(localizedPath(locale, item.path), {
          ...(item.lastModified && item.lastModifiedLocales?.includes(locale)
            ? { lastModified: new Date(item.lastModified) }
            : {}),
          changeFrequency: item.changeFrequency,
          priority: item.priority,
          alternates: routeAlternates(item.path, locales),
        }),
      );
    }
  }

  const guideAndZhOnlyStaticPaths: Array<{
    path: string;
    changeFrequency: SitemapEntry['changeFrequency'];
    priority: number;
    lastModified?: string;
  }> = [
    {
      path: '/articles/special-industrial-furnace-procurement-assessment',
      changeFrequency: 'monthly',
      priority: 0.65,
      lastModified: approvedProcurementPages.equipment.publishedModifiedAt,
    },
    {
      path: '/service/industrial-furnace-parts-purchasing',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      path: '/products/detail/copper-wire-annealing-line/inquiry-checklist',
      changeFrequency: 'monthly',
      priority: 0.65,
    },
    {
      path: '/service/furnace-renovation-overhaul',
      changeFrequency: 'monthly',
      priority: 0.72,
      lastModified: FURNACE_RENOVATION_OVERHAUL_SEO.modifiedTime,
    },
    {
      path: '/articles/gongye-lu-baojia-canshu',
      changeFrequency: 'monthly',
      priority: 0.64,
      lastModified: INDUSTRIAL_FURNACE_QUOTE_PARAMS_SEO.modifiedTime,
    },
    {
      path: '/articles/laojiu-rechuli-lu-daxiu-haishi-maixin',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: OLD_HEAT_TREATMENT_FURNACE_REPAIR_OR_REPLACE_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-wendu-bujun-zhenggai',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: TEMPERATURE_UNIFORMITY_REMEDIATION_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-gaizao-fengxian-zhouqi',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: FURNACE_RENOVATION_RISK_CYCLE_GUIDE_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-luchen-fanxin',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: FURNACE_LINING_RENOVATION_GUIDE_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-dian-gai-ran-yure-huishou',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: FURNACE_ENERGY_CONVERSION_HEAT_RECOVERY_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-kongzhi-xitong-shengji',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: FURNACE_CONTROL_SYSTEM_UPGRADE_SEO.modifiedTime,
    },
    {
      path: '/solutions/rechuli-lu-tingchan-chongqi-banqian-fuchan',
      changeFrequency: 'monthly',
      priority: 0.7,
      lastModified: FURNACE_RESTART_RELOCATION_REMANUFACTURING_SEO.modifiedTime,
    },
    { path: '/solutions/rechuli-lu-changjia', changeFrequency: 'monthly', priority: 0.78 },
    { path: '/solutions/jiangsu-gongye-lu-changjia', changeFrequency: 'monthly', priority: 0.76 },
    {
      path: '/solutions/continuous-heat-treatment-line',
      changeFrequency: 'monthly',
      priority: 0.86,
    },
  ];

  const englishGuidePaths = new Set([
    '/articles/gongye-lu-baojia-canshu',
    '/articles/laojiu-rechuli-lu-daxiu-haishi-maixin',
    '/service/industrial-furnace-parts-purchasing',
    '/articles/special-industrial-furnace-procurement-assessment',
    '/products/detail/copper-wire-annealing-line/inquiry-checklist',
    '/service/furnace-renovation-overhaul',
    ...englishSolutions.map((item) => `/solutions/${item.slug}`),
  ]);
  for (const item of guideAndZhOnlyStaticPaths) {
    const locales = englishGuidePaths.has(item.path) ? sitemapLocales : zhOnlyLocales;
    for (const locale of locales) {
      // English pages are new local content; do not invent a deployed revision date.
      const modified = locale === 'en' ? undefined : item.lastModified;
      routes.push(
        route(localizedPath(locale, item.path), {
          ...(modified ? { lastModified: new Date(modified) } : {}),
          changeFrequency: item.changeFrequency,
          priority: item.priority,
          alternates: routeAlternates(item.path, locales),
        }),
      );
    }
  }

  return routes;
}

function collectProductRoutes(): MetadataRoute.Sitemap {
  const existingRoutes = sitemapLocales.flatMap((locale) =>
    STATIC_PRODUCTS.map((product) => {
      // Chinese product revisions are not evidence of an English content update.
      const modifiedTime = locale === 'zh' ? PRODUCT_DETAIL_SEO[product.slug]?.modifiedTime : undefined;

      return route(localizedPath(locale, `/products/detail/${product.slug}`), {
        ...(modifiedTime ? { lastModified: new Date(modifiedTime) } : {}),
        changeFrequency: 'monthly',
        priority: 0.8,
        images: publicPathExists(product.image) ? [absoluteUrl(product.image)] : undefined,
        alternates: routeAlternates(`/products/detail/${product.slug}`, sitemapLocales),
      });
    }),
  );
  const existingSlugs = new Set(STATIC_PRODUCTS.map((product) => product.slug));
  const newRoutes = heatTreatmentLines
    .filter((line) => !existingSlugs.has(line.slug))
    .flatMap((line) => {
      const locales = getEnglishProductionLine(line.slug) ? sitemapLocales : zhOnlyLocales;
      return locales.map((locale) => route(localizedPath(locale, `/products/detail/${line.slug}`), {
        // Omit the date until this production line has a verified content revision date.
        changeFrequency: 'monthly',
        priority: 0.8,
        alternates: routeAlternates(`/products/detail/${line.slug}`, locales),
      }));
    });
  const additionalRoutes = additionalFurnaces.flatMap((furnace) =>
    sitemapLocales.map((locale) =>
      route(localizedPath(locale, `/products/detail/${furnace.id}`), {
        changeFrequency: 'monthly',
        priority: 0.8,
        images: furnace.id === 'shovel-furnace'
          ? shovelGalleryImages.map(({ src }) => src).filter(publicPathExists).map((path) => absoluteUrl(path))
          : publicPathExists(furnace.image) ? [absoluteUrl(furnace.image)] : undefined,
        alternates: routeAlternates(`/products/detail/${furnace.id}`, sitemapLocales),
      }),
    ),
  );
  return [...existingRoutes, ...newRoutes, ...additionalRoutes];
}

async function collectNewsRoutes(): Promise<MetadataRoute.Sitemap> {
  const newsResult = await getCompleteSitemapNews();

  if (newsResult.error || !newsResult.data) {
    throw new Error(
      `Cannot generate a complete sitemap: ${newsResult.error || 'news unavailable'}`,
    );
  }

  const items = filterCanonicalNewsItems(newsResult.data ?? []).filter((article) => {
    const status = 'status' in article ? article.status : undefined;
    const isPublished = 'isPublished' in article ? article.isPublished : undefined;

    return article.slug && status === 'published' && isPublished === true;
  });

  return items.flatMap((article) => {
    const locales = hasPublishableEnglishNews(article) ? sitemapLocales : zhOnlyLocales;
    return locales.map((locale) => {
      const sourceCover =
        (locale === 'en' && (article.englishCoverImage || getReviewedEnglishNewsCover(article.slug, article.coverImage))) || article.coverImage;
      const coverImage = sourceCover && reviewedNewsImage(sourceCover);
      const modified = safeLastModified(getNewsContentModifiedTime(article, locale));
      const entry = route(localizedPath(locale, `/news/${article.slug}`), {
        lastModified: modified,
        changeFrequency: 'monthly',
        priority: 0.6,
        images:
          coverImage && publicPathExists(coverImage)
            ? [absoluteUrl(coverImage)]
            : undefined,
        alternates: routeAlternates(`/news/${article.slug}`, locales),
      });
      // These releases can straddle Beijing midnight. Each article supplies its own live timestamp.
      if (locale === 'zh' && newChineseArticleSlugs.has(article.slug) && modified) {
        entry.lastModified = beijingCalendarDay.format(modified);
      }
      return entry;
    });
  });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const cases = getPublicCases();
  const englishCases = getEnglishCases();
  const englishSlugs = new Set(englishCases.map((item) => item.slug));
  const caseRoutes = cases.map((item) =>
    route(`/zh/case/${item.slug}`, {
      alternates: routeAlternates(`/case/${item.slug}`, englishSlugs.has(item.slug) ? sitemapLocales : zhOnlyLocales),
      // An editorial date alone is not evidence that a draft has been published.
      // Retain its source metadata, but advertise sitemap freshness only after
      // the first publication is recorded.
      ...(item.datePublished
        ? { lastModified: safeLastModified(item.dateModified ?? item.datePublished) }
        : {}),
      changeFrequency: 'monthly',
      priority: 0.72,
    }),
  );
  // Case list pages are not listed: every approved case page is listed directly,
  // and the release contract accepts only unparameterised case addresses.
  return [
    ...collectStaticRoutes(),
    ...caseRoutes,
    ...englishCases.map((item) => route(`/en/case/${item.slug}`, {
      // route() uses the verified English release date when one is recorded.
      changeFrequency: 'monthly', priority: 0.72,
      alternates: routeAlternates(`/case/${item.slug}`, sitemapLocales),
    })),
    ...collectProductRoutes(),
    ...(await collectNewsRoutes()),
    ...collectChineseInfographicRoutes(),
  ]
    .filter((item) => !isWithdrawnTechnicalPath(item.url))
    // A public page must not advertise a withdrawn language version either.
    .map((item) => {
      const languages = item.alternates?.languages;
      if (!languages) return item;
      return {
        ...item,
        alternates: {
          ...item.alternates,
          languages: Object.fromEntries(
            Object.entries(languages).filter(([, url]) => !isWithdrawnTechnicalPath(String(url))),
          ),
        },
      };
    });
}
