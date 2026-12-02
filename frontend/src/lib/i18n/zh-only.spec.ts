import { APPROVED_GUIDE_PATHS } from '@/lib/publication-scope';
import { describe, expect, it } from 'vitest';
import { isZhOnlyPath, localizeOrHideHref } from './zh-only';
import { BUCKET_TEETH_INFOGRAPHIC_SLUG } from '@/lib/news-content-type';
import { getInfographic, infographicResources } from '@/lib/infographics';

it('advertises an English infographic only when its English edition exists', () => {
  for (const { slug } of infographicResources) {
    const path = '/infographics/' + slug;
    expect(isZhOnlyPath(path)).toBe(!getInfographic(slug, 'en'));
    expect(localizeOrHideHref(path, 'en')).toBe(slug === BUCKET_TEETH_INFOGRAPHIC_SLUG ? '/en' + path : null);
  }
});

describe('case language availability', () => {
  it('links English readers only to approved English case pages', () => {
    expect(isZhOnlyPath('/zh/case')).toBe(false);
    expect(isZhOnlyPath('/zh/case/stainless-strip-annealing-supply-scope')).toBe(false);
    expect(localizeOrHideHref('/zh/case/stainless-strip-annealing-supply-scope', 'en')).toBe('/en/case/stainless-strip-annealing-supply-scope');
    // Translated but unapproved pages stay hidden.
    expect(isZhOnlyPath('/zh/case/rt4-75-6-trolley-furnace-proposal')).toBe(true);
    expect(localizeOrHideHref('/zh/case/rt4-75-6-trolley-furnace-proposal', 'en')).toBeNull();
  });
  it.each(['/zh/case/new-project', '/en/case/new-project/', '/case/new-project?from=list#details'])('recognizes content-driven case paths: %s', (path) => {
    expect(isZhOnlyPath(path)).toBe(true);
    expect(localizeOrHideHref(path, 'en')).toBeNull();
  });

  it('hides Chinese case links while preserving genuine English product links', () => {
    expect(localizeOrHideHref('/case/new-project?from=list', 'zh')).toBeNull();
    expect(localizeOrHideHref('/zh/products/detail/shovel-furnace', 'en')).toBe('/en/products/detail/shovel-furnace');
    expect(isZhOnlyPath('/zh/case-study-guide')).toBe(false);
    expect(localizeOrHideHref('https://example.com/case/test', 'en')).toBe('https://example.com/case/test');
  });
});

describe('approved bilingual guides', () => {
  it.each([...APPROVED_GUIDE_PATHS])('opens the English counterpart of %s and resolves unprefixed Chinese links', (path) => {
    expect(isZhOnlyPath(path)).toBe(false);
    expect(isZhOnlyPath(path.replace('/zh/', '/en/'))).toBe(false);
    expect(localizeOrHideHref(path, 'en')).toBe(path.replace('/zh/', '/en/'));
    expect(localizeOrHideHref(path.replace('/zh/', '/'), 'zh')).toBe(path);
  });
});
