import { setTimeout as pauseForResponse } from 'node:timers/promises';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { unstable_cache } from 'next/cache';
import { getAllNewsForDecisionCenter } from '@/lib/api/news';
import { getNewsDecisionCenterCards, getNewsDecisionCenterData, getNewsResourceListData } from './news-decision-center.server';
import * as englishCases from './cases/english';
import { getNewsListView, parseNewsListState, toNewsListLiteCards } from './news-list-client';
import { getHomepageNewsData } from './homepage-news.server';
import * as newsMapping from './news';
import type { NewsApiItem } from '@/types/news';

vi.mock('server-only', () => ({}));
vi.mock('node:timers/promises', async () => {
  const actual = await vi.importActual<typeof import('node:timers/promises')>('node:timers/promises');
  return { ...actual, setTimeout: vi.fn(actual.setTimeout) };
});
vi.mock('react', async () => ({
  ...(await vi.importActual<typeof import('react')>('react')),
  cache: <T>(callback: T) => callback,
}));
// Exercise loader/error boundaries here; real cache hits are checked against
// the running Next server, rather than reimplementing its cache in this test.
vi.mock('next/cache', () => ({ unstable_cache: vi.fn((loader) => loader) }));
vi.mock('@/lib/api/news', () => ({ getAllNewsForDecisionCenter: vi.fn() }));

const article: NewsApiItem = {
  id: 1001,
  categoryId: 1,
  slug: 'loading-cache-test',
  titleZh: '台车炉资料',
  summaryZh: '资料摘要。',
  contentZh: '<p>正文独有搜索词。</p>',
  publishDate: '2026-09-01T00:00:00.000Z',
  contentUpdatedAt: '2026-09-02T00:00:00.000Z',
  viewCount: 12,
  isPublished: true,
  status: 'published',
};

beforeEach(() => {
  vi.mocked(getAllNewsForDecisionCenter).mockReset();
  vi.mocked(pauseForResponse).mockClear();
});

describe('prepared news collection', () => {
  it('caches the prepared collection for five minutes while retaining search and sorting data', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
    const result = await getNewsDecisionCenterData('zh');
    expect(vi.mocked(unstable_cache).mock.calls[0][2]).toEqual({ revalidate: 300 });
    expect(result.error).toBeNull();
    expect(result.data?.[0]).toMatchObject({
      id: article.id,
      date: article.publishDate,
      updatedAt: article.contentUpdatedAt,
      viewCount: 12,
    });
    expect(result.data?.[0].searchText).toContain('正文独有搜索词');
    expect(result.data?.[0]).not.toHaveProperty('source');
  });

  it('throws inside the cache boundary on failure instead of caching an error or partial list', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: null, error: 'offline' });
    const cachedLoader = vi.mocked(unstable_cache).mock.calls[0][0];
    await expect(cachedLoader('zh')).rejects.toThrow('offline');
    await expect(getNewsDecisionCenterData('zh')).resolves.toEqual({
      data: null,
      error: '资料暂时无法加载',
    });

    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
    expect((await getNewsDecisionCenterData('zh')).data).toHaveLength(2);
  });

  it('accepts a successfully loaded empty collection', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [], error: null });
    const result = await getNewsDecisionCenterData('zh');
    expect(result.error).toBeNull();
    expect(result.data?.map((item) => item.href)).toEqual([
      '/zh/articles/special-industrial-furnace-procurement-assessment',
    ]);
  });

  it('shares simultaneous cold loads and permits a fresh load after completion', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
    const results = await Promise.all(
      Array.from({ length: 5 }, () => getNewsDecisionCenterData('zh')),
    );
    expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(1);
    expect(results.every((result) => result.data?.[0].id === article.id)).toBe(true);

    // Persistent caching is mocked out: no completed result may remain in the
    // in-flight map, otherwise a later CMS change could never become visible.
    await getNewsDecisionCenterData('zh');
    expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(2);
  });

  it('releases a shared failed load so the next request can recover', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockRejectedValueOnce(new Error('offline'));
    const results = await Promise.all([
      getNewsDecisionCenterData('zh'),
      getNewsDecisionCenterData('zh'),
    ]);
    expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(1);
    expect(results.every((result) => result.data === null && result.error)).toBe(true);

    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
    expect((await getNewsDecisionCenterData('zh')).data).toHaveLength(2);
    expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(2);
  });

  it('keeps concurrent Chinese and English collections separate', async () => {
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
    const [zh, en] = await Promise.all([
      getNewsDecisionCenterData('zh'),
      getNewsDecisionCenterData('en'),
    ]);
    expect(zh.data).toHaveLength(2);
    expect(en.data?.map((item) => item.id)).toEqual([-1]);
  });
});

it('keeps English lists restricted to complete translations and uses English search content', async () => {
  const translated = {
    ...article,
    id: 1002,
    titleEn: 'Trolley furnace selection',
    summaryEn: 'English summary',
    contentEn: '<p>English-only search phrase.</p>',
  };
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({
    data: [article, translated],
    error: null,
  });
  const result = await getNewsDecisionCenterData('en');
  expect(result.data?.map((item) => item.id)).toEqual([translated.id, -1]);
  expect(result.data?.[0].title.en).toBe(translated.titleEn);
  expect(result.data?.[0].searchText).toContain('English-only search phrase');
  expect((await getNewsDecisionCenterData('zh')).data).toHaveLength(3);
});


it('lets the homepage deadline run while a large collection is still being prepared', async () => {
  const items = Array.from({ length: 128 }, (_, index) => ({
    ...article, id: 10000 + index, slug: `deadline-regression-${index}`,
  }));
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: items, error: null });
  const originalMap = newsMapping.mapNewsCard;
  const mapping = vi.spyOn(newsMapping, 'mapNewsCard').mockImplementation((locale, item) => {
    // Real elapsed CPU work models the synchronous rich-text parsing in a cold
    // collection. Fake timers alone cannot expose a blocked event loop.
    const until = performance.now() + 12;
    while (performance.now() < until) { /* bounded synchronous card work */ }
    return originalMap(locale, item);
  });
  const complete = getNewsDecisionCenterData('zh');
  try {
    await expect(getHomepageNewsData('zh')).resolves.toEqual({ data: null, error: '\u8d44\u6599\u6682\u65f6\u65e0\u6cd5\u52a0\u8f7d' });
    expect(mapping.mock.calls.length).toBeGreaterThan(0);
    expect(mapping.mock.calls.length).toBeLessThan(items.length);
    const result = await complete;
    expect(result.error).toBeNull();
    expect(result.data?.filter(item => item.id >= 10000).map(item => item.id)).toEqual(items.map(item => item.id));
    expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(1);
  } finally {
    await complete;
    mapping.mockRestore();
  }
});


it('shares homepage and list preparation, then restores normal list scheduling', async () => {
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
  const [home, list] = await Promise.all([
    getNewsDecisionCenterData('zh', true),
    getNewsDecisionCenterData('zh'),
  ]);
  expect(home).toEqual(list);
  expect(getAllNewsForDecisionCenter).toHaveBeenCalledTimes(1);
  expect(pauseForResponse).toHaveBeenCalled();

  vi.mocked(pauseForResponse).mockClear();
  expect((await getNewsDecisionCenterData('zh')).data).toEqual(list.data);
  expect(pauseForResponse).not.toHaveBeenCalled();
});

it('does not leave ordinary list reads throttled after a failed homepage preparation', async () => {
  vi.mocked(getAllNewsForDecisionCenter).mockRejectedValueOnce(new Error('offline'));
  expect((await getNewsDecisionCenterData('zh', true)).data).toBeNull();
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
  expect((await getNewsDecisionCenterData('zh')).data?.[0].id).toBe(article.id);
  expect(pauseForResponse).not.toHaveBeenCalled();
});

it.each(['zh', 'en'] as const)('keeps the localized public case in plain and filtered %s lists', async (locale) => {
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [article], error: null });
  const cards = await getNewsDecisionCenterCards(locale);
  const href = `/${locale}/case/stainless-strip-annealing-supply-scope`;
  const matches = cards.filter((card) => card.href === href);
  expect(matches).toHaveLength(1);
  expect(matches[0].date).toBe('2026-09-18T01:00:00+08:00');
  expect((await getNewsResourceListData(locale)).data).toEqual(cards);
  const graphicSlugs = cards.filter((card) => card.contentType === 'infographic').map((card) => card.slug);
  expect(graphicSlugs).toHaveLength(locale === 'zh' ? 27 : 6);
  expect(graphicSlugs).toEqual(expect.arrayContaining([
    'bearing-ring-mesh-belt-supplier-checklist', 'crankshaft-mesh-belt-purchasing-checklist',
    'aluminum-solution-quench-transfer-checklist', 'bucket-teeth-liners-furnace-selection',
    'aluminum-cylinder-drop-bottom-quench-water-entry', 'wound-cylinder-curing-batch-or-continuous',
  ]));
  const filtered = getNewsListView(toNewsListLiteCards(cards, locale), parseNewsListState('furnace=line'), 10);
  expect(filtered.items.map((item) => item.href)).toContain(href);
  const { data: articles } = await getNewsDecisionCenterData(locale);
  expect(articles?.some((item) => item.href === href)).toBe(false);
  expect(articles?.some((item) => item.contentType === 'infographic')).toBe(false);
});

it('omits the English case if the public reader withdraws the translation', async () => {
  vi.mocked(getAllNewsForDecisionCenter).mockResolvedValue({ data: [], error: null });
  const unavailable = vi.spyOn(englishCases, 'getEnglishCase').mockReturnValue(undefined);
  try {
    const remaining = [
      'special-industrial-furnace-procurement-assessment',
      'crankshaft-mesh-belt-purchasing-checklist', 'aluminum-solution-quench-transfer-checklist',
      'bearing-ring-mesh-belt-supplier-checklist', 'bucket-teeth-liners-furnace-selection',
      'aluminum-cylinder-drop-bottom-quench-water-entry', 'wound-cylinder-curing-batch-or-continuous',
    ];
    expect((await getNewsDecisionCenterCards('en')).map(item => item.slug)).toEqual(remaining);
    expect((await getNewsResourceListData('en')).data?.map(item => item.slug)).toEqual(remaining);
  } finally {
    unavailable.mockRestore();
  }
});
