import approvedGuidePaths from '../../../ops/releases/approved-guides.json';
import { bilingualInfographicSlugs, chineseOnlyInfographicSlugs } from './news-content-type';
import type { Locale } from '@/types/site';

// An English translation requires explicit approval, even when the Chinese guide is public.
export const APPROVED_GUIDE_PATHS: ReadonlySet<string> = new Set(approvedGuidePaths);
/** Additional exact Chinese procurement pages approved separately from the eleven guides. */
export const APPROVED_PROCUREMENT_PATHS: ReadonlySet<string> = new Set([
  '/zh/articles/special-industrial-furnace-procurement-assessment',
  '/zh/service/industrial-furnace-parts-purchasing',
]);
export const ENGLISH_EQUIPMENT_PROCUREMENT_PATH = '/en/articles/special-industrial-furnace-procurement-assessment';

const englishGuidePaths = new Set<string>([
  '/zh/solutions/rechuli-lu-wendu-bujun-zhenggai',
  '/zh/solutions/rechuli-lu-luchen-fanxin',
  '/zh/solutions/rechuli-lu-dian-gai-ran-yure-huishou',
  '/zh/solutions/rechuli-lu-kongzhi-xitong-shengji',
  '/zh/solutions/rechuli-lu-tingchan-chongqi-banqian-fuchan',
  '/zh/solutions/rechuli-lu-gaizao-fengxian-zhouqi',
  '/zh/articles/laojiu-rechuli-lu-daxiu-haishi-maixin',
  '/zh/articles/gongye-lu-baojia-canshu',
  '/zh/solutions/continuous-heat-treatment-line',
  '/zh/solutions/jiangsu-gongye-lu-changjia',
  '/zh/solutions/rechuli-lu-changjia',
]);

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

export function isPublishedGuide(locale: string, chinesePath: string): boolean {
  if (!APPROVED_GUIDE_PATHS.has(chinesePath)) return false;
  return locale === 'zh' || (locale === 'en' && englishGuidePaths.has(chinesePath));
}

export function isPublishedProcurementPage(locale: string, chinesePath: string): boolean {
  return (locale === 'zh' || locale === 'en') && APPROVED_PROCUREMENT_PATHS.has(chinesePath);
}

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
