import { isWithdrawnTechnicalPath } from '@/lib/publication-scope';
import { PUBLIC_ENGLISH_CASE_SLUGS } from '@/lib/cases/public-case-allowlist';
import { fixedPageLocales } from '@/lib/fixed-page-publication';
import type { Locale } from '@/types/site';

export { ZH_ONLY_PATHS } from '@/lib/fixed-page-publication';

function stripLocale(path: string): string {
  const stripped = path.replace(/^\/(zh|en)(?=\/|$)/, '');
  return stripped === '' ? '/' : stripped;
}

/** True if the path (with or without a locale prefix) is a Chinese-only page. */
export function isZhOnlyPath(path: string): boolean {
  const pathname = stripLocale(path.split(/[?#]/, 1)[0]).replace(/\/+$/, '') || '/';
  // English case pages exist only for owner-approved English copies; the server
  // also checks source publication and fingerprints before serving any body.
  if (pathname === '/case') return PUBLIC_ENGLISH_CASE_SLUGS.size === 0;
  if (pathname.startsWith('/case/')) return !PUBLIC_ENGLISH_CASE_SLUGS.has(pathname.slice('/case/'.length));
  const locales = fixedPageLocales(pathname);
  return locales.includes('zh') && !locales.includes('en');
}

/**
 * Localize an internal href to the current locale, or return null when the
 * target only exists in Chinese and we are rendering English — so callers can
 * hide the link instead of emitting a /en/* URL that 404s or a /zh/* URL that
 * bounces an English user back into Chinese. External hrefs and in-page anchors
 * are returned unchanged.
 */
export function localizeOrHideHref(rawPath: string, locale: Locale): string | null {
  if (!rawPath.startsWith('/')) {
    return rawPath;
  }
  const normalized = stripLocale(rawPath);
  if (isWithdrawnTechnicalPath(`/${locale}${normalized === '/' ? '' : normalized}`)) return null;
  if (locale === 'en' && isZhOnlyPath(normalized)) {
    return null;
  }
  return normalized === '/' ? `/${locale}` : `/${locale}${normalized}`;
}
