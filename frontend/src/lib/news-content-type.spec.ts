import { describe, expect, it } from 'vitest';
import { buildNewsDecisionHref, filterAndSortNewsDecisionItems } from './news-decision-center';
import { getInfographicCards } from './infographics';
import { isTechnicalArticleCard, newsTypeFromCategory, normalizeNewsContentFormat } from './news-content-type';
import { includeInfographicNewsResources, includeStandaloneNewsResources } from './news-list-resources';
import {
  getNewsListView,
  hasNewsListFilters,
  isSameNewsListState,
  parseNewsListState,
  toNewsListLiteCards,
} from './news-list-client';

describe('independent infographic resources', () => {
  const cards = includeInfographicNewsResources(includeStandaloneNewsResources([], 'zh'), 'zh');

  it('keeps article and infographic results separate in both server and hydrated lists', () => {
    for (const source of [cards, toNewsListLiteCards(cards, 'zh')]) {
      const graphics = getNewsListView(source, parseNewsListState('format=infographic'), 10);
      const articles = getNewsListView(source, parseNewsListState('format=article'), 10);
      expect(graphics.total).toBe(27);
      expect(graphics.items).toHaveLength(10);
      expect(graphics.items.every((item) => item.contentType === 'infographic')).toBe(true);
      expect(articles.items.every((item) => item.contentType !== 'infographic')).toBe(true);
      expect(graphics.total + articles.total).toBe(cards.length);
      expect(graphics.items.slice(0, 7).map((item) => item.slug)).toEqual([
        'circlip-retaining-ring-mesh-belt-selection', 'forklift-quench-water-entry-timing',
        'chain-plates-pins-mesh-belt-selection',
        'aluminum-solution-quench-transfer-checklist', 'crankshaft-mesh-belt-purchasing-checklist',
        'bearing-ring-mesh-belt-supplier-checklist', 'bucket-teeth-liners-furnace-selection',
      ]);
      const nextPage = getNewsListView(source, parseNewsListState('format=infographic&page=2'), 10);
      expect(nextPage.items).toHaveLength(10);
      const lastPage = getNewsListView(source, parseNewsListState('format=infographic&page=3'), 10);
      expect(lastPage.items).toHaveLength(7);
      expect(lastPage.items.slice(-2).map((item) => item.slug)).toEqual([
        'aluminum-cylinder-drop-bottom-quench-water-entry', 'wound-cylinder-curing-batch-or-continuous',
      ]);
      expect(new Set([...graphics.items, ...nextPage.items, ...lastPage.items].map((item) => item.slug)).size).toBe(27);
      expect(graphics.items[0].date).toBe('');
    }
  });

  it.each(['recommended', 'updated'])('protects the eight forklift guides and the three new cards in %s order', (sort) => {
    for (const source of [cards, toNewsListLiteCards(cards, 'zh')]) {
      const view = (page: number) => getNewsListView(
        [...source].reverse(), parseNewsListState(`format=infographic&sort=${sort}&page=${page}`), 10,
      ).items.map((item) => item.slug);
      expect([...view(1), ...view(2)].slice(0, 16)).toEqual([
        'circlip-retaining-ring-mesh-belt-selection', 'forklift-quench-water-entry-timing',
        'chain-plates-pins-mesh-belt-selection',
        'aluminum-solution-quench-transfer-checklist', 'crankshaft-mesh-belt-purchasing-checklist',
        'bearing-ring-mesh-belt-supplier-checklist', 'bucket-teeth-liners-furnace-selection',
        'fork-long-bars-quench-transfer-time', 'fork-pipe-flanges-basket-immersion',
        'fork-copper-wire-four-chambers-one-car', 'fork-furnace-trays-and-trial-workpieces',
        'fork-two-furnaces-two-cooling-boxes', 'fork-copper-coil-furnace-net-load',
        'fork-alloy-bars-650-tonnes-monthly', 'fork-gas-solution-natural-gas-per-tonne',
        'mesh-belt-500-screws',
      ]);
    }
  });

  it('defaults plain, legacy all and unknown URLs to articles without changing pagination URLs', () => {
    for (const query of ['', 'format=all', 'format=unknown', 'format=article']) {
      const state = parseNewsListState(query);
      expect(getNewsListView(cards, state, 10).items.every((item) => item.contentType !== 'infographic')).toBe(true);
      expect(buildNewsDecisionHref('/zh/news', { ...state, page: 2 })).toBe('/zh/news?page=2');
    }
  });

  it('shows the translated infographics in both English list renderings', () => {
    expect(normalizeNewsContentFormat('infographic', 'en')).toBe('infographic');
    const cards = includeInfographicNewsResources(includeStandaloneNewsResources([], 'en'), 'en');
    for (const source of [cards, toNewsListLiteCards(cards, 'en')]) {
      const view = getNewsListView(source, parseNewsListState('format=infographic', 'en'), 10);
      expect(view.items.map((item) => item.href)).toEqual([
        '/en/infographics/aluminum-solution-quench-transfer-checklist', '/en/infographics/crankshaft-mesh-belt-purchasing-checklist',
        '/en/infographics/bearing-ring-mesh-belt-supplier-checklist', '/en/infographics/bucket-teeth-liners-furnace-selection',
        '/en/infographics/aluminum-cylinder-drop-bottom-quench-water-entry', '/en/infographics/wound-cylinder-curing-batch-or-continuous',
      ]);
      expect(view.items[0].title.en).toContain('Aluminium');
      expect(view.items[1].title.en).toContain('crankshafts');
      expect(view.items[2].title.en).toContain('Small bearing rings');
      expect(view.items.slice(0, 3).every(item => item.image?.endsWith('checklist-en.png'))).toBe(true);
      expect(view.items[3].title.en).toContain('bucket teeth');
      expect(view.items[3].image).toMatch(/01-en\.png$/);
      expect(getNewsListView(source, parseNewsListState('', 'en'), 10).items.every(item => item.contentType !== 'infographic')).toBe(true);
    }
  });

  it('combines image-text search with topic, equipment and content format', () => {
    const matching = {
      format: 'infographic',
      query: '4700',
      topic: 'quality',
      furnace: 'mesh-belt',
    };
    expect(filterAndSortNewsDecisionItems(cards, matching)).toHaveLength(1);
    expect(filterAndSortNewsDecisionItems(cards, { ...matching, format: 'article' })).toHaveLength(
      0,
    );
    expect(filterAndSortNewsDecisionItems(cards, { ...matching, furnace: 'pit' })).toHaveLength(0);
    expect(
      filterAndSortNewsDecisionItems(cards, { ...matching, topic: 'procurement' }),
    ).toHaveLength(0);
    expect(
      includeInfographicNewsResources(getInfographicCards(), 'zh').filter(
        (item) => item.contentType === 'infographic',
      ),
    ).toHaveLength(getInfographicCards().length);
  });

  it('keeps the imported supply and solid-solution topics out of unrelated equipment results', () => {
    const cooling = filterAndSortNewsDecisionItems(cards, {
      format: 'infographic',
      query: '304',
      topic: 'procurement',
      furnace: 'mesh-belt',
    });
    expect(cooling.map((item) => item.slug)).toEqual(['mesh-belt-cooling-water-supply']);
    const liner = filterAndSortNewsDecisionItems(cards, { format: 'infographic', query: '1600' });
    expect(liner.map((item) => item.slug)).toEqual(['aluminum-liner-solution-furnace-basket-load']);
    expect(
      filterAndSortNewsDecisionItems(cards, {
        format: 'infographic',
        query: '1600',
        furnace: 'mesh-belt',
      }),
    ).toEqual([]);
  });

  it('retains content format through shareable URLs, page changes and history comparisons', () => {
    const href = buildNewsDecisionHref('/zh/news', {
      format: 'infographic',
      topic: 'quality',
      furnace: 'mesh-belt',
      page: 2,
    });
    const state = parseNewsListState(href.split('?')[1]);
    expect(state).toMatchObject({
      format: 'infographic',
      topic: 'quality',
      furnace: 'mesh-belt',
      page: 2,
    });
    expect(hasNewsListFilters(parseNewsListState('format=article'))).toBe(false);
    expect(isSameNewsListState(parseNewsListState(''), parseNewsListState('format=article'))).toBe(
      true,
    );
    expect(isSameNewsListState(parseNewsListState(''), parseNewsListState('format=unknown'))).toBe(
      true,
    );
    expect(getNewsListView(cards, state, 10).page).toBe(1);
  });
});

describe('project reports', () => {
  const [legacy] = includeStandaloneNewsResources([], 'zh');
  const report = {
    ...legacy, id: 2, slug: 'layout-specimen', href: undefined,
    contentType: newsTypeFromCategory('project-report'),
  };

  it('uses the selected category and preserves the default type for older articles', () => {
    expect(newsTypeFromCategory('company-news')).toBe('article');
    expect(newsTypeFromCategory(null)).toBe('article');
    expect([legacy, report].filter(isTechnicalArticleCard)).toEqual([legacy]);
  });

  it.each(['zh', 'en'] as const)('keeps direct links and browser filters consistent in %s', (locale) => {
    const state = parseNewsListState('format=project-report', locale);
    expect(hasNewsListFilters(state)).toBe(true);
    expect(buildNewsDecisionHref('/' + locale + '/news', state)).toBe('/' + locale + '/news?format=project-report');
    const cards = includeInfographicNewsResources([legacy, report], locale);
    for (const data of [cards, toNewsListLiteCards(cards, locale)]) {
      expect(getNewsListView(data, state, 10).items.map((item) => item.slug)).toEqual([report.slug]);
      expect(getNewsListView(data, parseNewsListState(''), 10).items.map((item) => item.slug)).toEqual([legacy.slug]);
      expect(getNewsListView(data, parseNewsListState('format=infographic'), 10).items).not.toContainEqual(report);
    }
  });
});
