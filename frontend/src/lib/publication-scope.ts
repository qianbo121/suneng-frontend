import { LOCAL_REVIEW_CASE_SLUGS, FASTENER_CASE_PATH, fastenerCaseVisible } from './cases/fastener-case-entry';
import approvedGuidePaths from '../../../ops/releases/approved-guides.json';
import { PUBLIC_CASE_SLUGS, PUBLIC_ENGLISH_CASE_SLUGS } from '@/lib/cases/public-case-allowlist';

/** The default remains closed; the owner approved the listed Chinese guides. */
export const TECHNICAL_CONTENT_PUBLISHED = false;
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
const englishProcurementPaths = new Set([
  '/zh/articles/special-industrial-furnace-procurement-assessment',
  '/zh/service/industrial-furnace-parts-purchasing',
]);

export function isPublishedProcurementPage(locale: string, chinesePath: string): boolean {
  if (locale === 'en') return englishProcurementPaths.has(chinesePath);
  return locale === 'zh' && APPROVED_PROCUREMENT_PATHS.has(chinesePath);
}
function isApprovedChinesePath(path: string): boolean {
  return APPROVED_GUIDE_PATHS.has(path) || APPROVED_PROCUREMENT_PATHS.has(path);
}
export function isPublishedGuide(locale: string, chinesePath: string): boolean {
  return locale === 'en' ? englishGuidePaths.has(chinesePath) : locale === 'zh' && APPROVED_GUIDE_PATHS.has(chinesePath);
}
export function hasPublishedGuides(locale: string, section: 'articles' | 'solutions'): boolean {
  return approvedGuidePaths.some((path) => path.startsWith(`/zh/${section}/`) && isPublishedGuide(locale, path));
}

const SITE_HOSTS = ['www.jssngyl.cn', 'jssngyl.cn', 'localhost', '127.0.0.1'];
const LOCALE = /^(?:zh|en)$/i;
const SECTION = /^(?:case|articles|solutions)$/i;

function decodeSegment(segment: string, rounds = 5): string {
  let current = segment;
  for (let round = 0; round < rounds; round += 1) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(current);
    } catch {
      // An undecodable escape stays as written: no router layer drops it.
      break;
    }
    if (decoded === current) break;
    current = decoded;
  }
  return current;
}

/**
 * Reduce a request path to the form the router could resolve it to, following
 * next-intl and URL parsing and erring towards the withdrawn sections: repeated
 * percent-decoding per segment, dropping tabs and line breaks, treating
 * backslashes as slashes, collapsing slashes, trimming surrounding whitespace
 * and control characters, and resolving dot segments.
 */
export function routablePathname(pathname: string): string {
  const decoded = pathname
    .split('/')
    .map((segment) => decodeSegment(segment))
    .join('/')
    .replace(/[\t\n\r]/g, '')
    .replace(/\\/g, '/')
    // A decoded "?" or "#" belongs to the path, not to a query or fragment.
    .replace(/[?#]/g, (char) => encodeURIComponent(char))
    .replace(/\/{2,}/g, '/');
  const resolved = new URL(decoded, 'https://www.jssngyl.cn').pathname;
  return resolved
    .split('/')
    .map((segment) => decodeSegment(segment, 1))
    .join('/');
}

/** The locale a withdrawn-page response should use for this request path. */
export function withdrawnPageLocale(pathname: string): 'zh' | 'en' {
  return /^\/en(?:\/|$)/i.test(routablePathname(pathname)) ? 'en' : 'zh';
}

/** Path segments without the leading and trailing slashes. */
function segmentsOf(path: string, decode: (segment: string) => string): string[] {
  const segments = path.replace(/\/+$/, '').split('/').map(decode);
  if (segments[0] === '') segments.shift();
  return segments;
}

function isWithdrawnSegments(segments: string[]): boolean {
  const locale = LOCALE.test(segments[0] ?? '') ? segments[0].toLowerCase() : undefined;
  const [section = '', ...rest] = locale ? segments.slice(1) : segments;
  if (!SECTION.test(section)) return false;
  if (section.toLowerCase() !== 'case') {
    const approved =
      locale === 'zh' && rest.length === 1 && isApprovedChinesePath(`/zh/${section}/${rest[0]}`);
    return !TECHNICAL_CONTENT_PUBLISHED && !approved;
  }
  if (process.env.NODE_ENV === 'development' && locale === 'zh' && rest.length === 1 && LOCAL_REVIEW_CASE_SLUGS.has(rest[0])) return false;
  const approved = locale === 'en' ? PUBLIC_ENGLISH_CASE_SLUGS : PUBLIC_CASE_SLUGS;
  if (rest.length === 0) return approved.size === 0;
  return rest.length > 1 || !approved.has(rest[0]);
}

/**
 * Case studies reopen article by article: the case index is public only when
 * the locale has an owner-approved case, and a case page only when its slug is
 * on that locale's approved list. Nested case paths are never public.
 *
 * A request is refused when either the widest reading of its path
 * (routablePathname) or the literal reading Next uses for route parameters
 * (each segment decoded once) names withdrawn content, so a case page must be
 * named exactly.
 */
export function isWithdrawnRequestPath(pathname: string): boolean {
  const canonical = routablePathname(pathname).replace(/\/+$/, '');
  if (canonical.startsWith('/en/')) {
    const zhPath = '/zh/' + canonical.slice(4);
    if (englishGuidePaths.has(zhPath) || englishProcurementPaths.has(zhPath)) {
      return pathname.replace(/\/+$/, '') !== canonical;
    }
  }
  if (
    isApprovedChinesePath(canonical) &&
    !isApprovedChinesePath(pathname.replace(/\/+$/, ''))
  )
    return true;
  return (
    isWithdrawnSegments(segmentsOf(routablePathname(pathname), (segment) => segment)) ||
    isWithdrawnSegments(segmentsOf(pathname, (segment) => decodeSegment(segment, 1)))
  );
}

/** Whether a link points at withdrawn content on this site; other hosts never do. */
export function isWithdrawnTechnicalPath(href: string): boolean {
  let pathname: string;
  try {
    const url = new URL(href, 'https://www.jssngyl.cn');
    if (!SITE_HOSTS.includes(url.hostname)) return false;
    pathname = url.pathname;
  } catch {
    return false;
  }
  return isWithdrawnRequestPath(pathname);
}

const stripCaseSources = new Set([
  '/products/detail/annealing-solution-line',
  '/news/suneng-stainless-steel-strip-annealing-furnace-project',
  '/news/shuju-news-28',
]);

// Case references included in the owner's approved bilingual article batch.
const articleCaseReferences: Record<string, readonly string[]> = {
  'mesh-belt-screw-quenching-carburizing-output': ['fastener-mesh-belt-quenching-carburizing'],
  'mesh-belt-line-cooling-tower-pump-supply': ['roller-belt-cooling-water-supply', 'roller-belt-stage-output'],
  '500mm-mesh-belt-austempering-hourly-output': ['overseas-austemper'],
  'mesh-belt-quenching-tempering-output-addition': ['roller-belt-stage-output'],
  'oil-quench-temper-300kg-whole-line-output': ['overseas-oil-quench'],
  'mesh-belt-u-bolt-maximum-output-specification': ['standard-parts-capacity'],
  'crankshaft-annual-pieces-hourly-throughput': ['crankshaft-annual-output'],
  'bright-quenching-one-tonne-hour-selection-inputs': ['bright-quench-design'],
  'steering-forging-shared-normalizing-quenching-furnace': ['steering-forgings'],
  'aluminum-liner-solution-furnace-basket-weight': ['cylinder-liner-solution-aging'],
  'long-bar-fork-furnace-quench-transfer-time': ['fork-long-bar-batch-quench'],
  'copper-wire-annealing-four-chambers-one-charging-car': ['fork-copper-wire-four-chamber-annealing'],
};

/** Limit case entrances to the reviewed sources while keeping public case URLs accessible. */
export function isHiddenCaseEntry(href: string, sourcePath?: string): boolean {
  try {
    const url = new URL(href, 'https://www.jssngyl.cn');
    if (!['www.jssngyl.cn', 'jssngyl.cn'].includes(url.hostname)) return false;
    if (sourcePath === '/zh/news/crankshaft-mesh-belt-quench-temper-supplier-selection' &&
        url.pathname === '/zh/case/crankshaft-annual-output' &&
        !isWithdrawnRequestPath(url.pathname)) return false;
    const source = sourcePath?.match(/^\/(zh|en)(\/.*)$/);
    const article = sourcePath?.match(/^\/(zh|en)\/news\/([^/]+)$/);
    const caseSlug = url.pathname.match(/^\/(zh|en)\/case\/([^/]+)$/);
    if (article && caseSlug && article[1] === caseSlug[1] &&
        Object.hasOwn(articleCaseReferences, article[2]) &&
        articleCaseReferences[article[2]]?.includes(caseSlug[2]) &&
        !isWithdrawnRequestPath(url.pathname)) return false;
    if (source && stripCaseSources.has(source[2]) &&
        url.pathname === `/${source[1]}/case/stainless-strip-annealing-supply-scope` &&
        !isWithdrawnRequestPath(url.pathname)) return false;
    if (routablePathname(url.pathname) === FASTENER_CASE_PATH && fastenerCaseVisible()) return false;
    return /^\/(?:zh\/|en\/)?case(?:\/|$)/i.test(routablePathname(url.pathname));
  } catch { return false; }
}
