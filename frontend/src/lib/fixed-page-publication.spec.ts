import { describe, expect, it } from 'vitest';
import { englishSolutions } from './english-solutions';
import { isZhOnlyPath, localizeOrHideHref } from './i18n/zh-only';
import { bilingualInfographicSlugs, chineseOnlyInfographicSlugs } from './news-content-type';
import { APPROVED_GUIDE_PATHS, APPROVED_PROCUREMENT_PATHS, isWithdrawnRequestPath } from './publication-scope';
import { fixedPageLocales, isReadableFixedPage } from './fixed-page-publication';

describe('fixed page publication across the language switcher, initial HTML and sitemap', () => {
  const paths = [...APPROVED_GUIDE_PATHS, ...APPROVED_PROCUREMENT_PATHS].map(p => p.slice(3));
  it('requires a single English solution for each approved solution', () => {
    const translated = englishSolutions.map(s => '/solutions/' + s.slug).sort();
    expect(translated).toEqual(paths.filter(p => p.startsWith('/solutions/')).sort());
  });
  it.each([...paths, '/inquiry', '/products/detail/copper-wire-annealing-line/inquiry-checklist',
    '/products/detail/fastener-quench-temper-line/cqi-9',
    ...bilingualInfographicSlugs.map(slug => '/infographics/' + slug)])('uses both approved variants for %s', (path) => {
    expect(fixedPageLocales(path)).toEqual(['zh', 'en']);
    for (const locale of ['zh', 'en'] as const) {
      const url = '/' + locale + path;
      expect(isReadableFixedPage(url)).toBe(true);
      expect(isWithdrawnRequestPath(url)).toBe(false);
      expect(localizeOrHideHref(path, locale)).toEqual(url);
      expect(isZhOnlyPath(url + '/?from=test')).toBe(false);
      expect(isReadableFixedPage(url + '/unknown')).toBe(false);
    }
  });
  it.each(chineseOnlyInfographicSlugs)('never invents an English graphic for %s', slug => {
    const path = '/infographics/' + slug;
    expect(fixedPageLocales(path)).toEqual(['zh']);
    expect(isReadableFixedPage('/zh' + path)).toBe(true);
    expect(isReadableFixedPage('/en' + path)).toBe(false);
    expect(localizeOrHideHref('/zh' + path + '?from=menu', 'en')).toBeNull();
  });
  it.each(['/articles/unknown', '/solutions/unknown', '/case/unpublished', '/news/draft',
    '/products/detail/unknown', '/inquiry/unknown', '/strength', '/partner', '/contact'])(
    'does not grant static publication for %s', path => {
      expect(fixedPageLocales(path)).toEqual([]);
      expect(isReadableFixedPage('/zh' + path)).toBe(false);
      expect(isReadableFixedPage('/en' + path)).toBe(false);
    });
});
