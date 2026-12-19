import { APPROVED_GUIDE_PATHS, APPROVED_PROCUREMENT_PATHS, isPublishedGuide } from './publication-scope';
import { bilingualInfographicSlugs, chineseOnlyInfographicSlugs } from './news-content-type';
import type { Locale } from '@/types/site';

const bilingualPages = new Set([
  '/products', '/about', '/inquiry',
  '/service', '/service/installation-after-sales', '/service/furnace-relocation-restart',
  '/service/selection-retrofit-guide', '/service/furnace-renovation-overhaul',
  '/products/detail/fastener-quench-temper-line/cqi-9',
  '/products/detail/copper-wire-annealing-line/inquiry-checklist',
  ...bilingualInfographicSlugs.map((slug) => '/infographics/' + slug),
]);

export const ZH_ONLY_PATHS: ReadonlySet<string> = new Set(
  chineseOnlyInfographicSlugs.map((slug) => '/infographics/' + slug),
);

// Exact unprefixed paths only. News, case and product records retain their own publication checks.
// Language availability is separate from verified dates and permission to index a Chinese graphic.
export function fixedPageLocales(path: string): Locale[] {
  if (ZH_ONLY_PATHS.has(path)) return ['zh'];
  if (bilingualPages.has(path)) return ['zh', 'en'];
  const zhPath = '/zh' + path;
  if (APPROVED_PROCUREMENT_PATHS.has(zhPath)) return ['zh', 'en'];
  if (!APPROVED_GUIDE_PATHS.has(zhPath)) return [];
  return isPublishedGuide('en', zhPath) ? ['zh', 'en'] : ['zh'];
}

export function isReadableFixedPage(path: string) {
  const match = /^\/(zh|en)(\/.*)$/.exec(path);
  return !!match && fixedPageLocales(match[2]).some((locale) => locale === match[1]);
}
