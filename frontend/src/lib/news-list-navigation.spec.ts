// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  RESOURCE_LIST_POSITION, currentResourceListSource, rememberArticleSource,
  requestResourceListRestore, resourceDetailHref,
  safeResourceListHref, saveResourceListPosition, takeResourceListRestore,
} from './news-list-navigation';

beforeEach(() => {
  sessionStorage.clear();
  history.replaceState({ __NA: true }, '', '/zh/news');
  vi.stubGlobal('scrollY', 720);
});
afterEach(() => vi.unstubAllGlobals());

describe('resource detail return context', () => {
  it('retains all list conditions and normalizes URL parameter order', () => {
    expect(safeResourceListHref('/zh/news?format=article&page=2&q=%E7%BD%91%E5%B8%A6&topic=quality&furnace=mesh-belt&sort=recommended', 'zh'))
      .toBe('/zh/news?sort=recommended&q=%E7%BD%91%E5%B8%A6&topic=quality&furnace=mesh-belt&page=2');
  });
  it.each(['https://evil.test/zh/news', '//evil.test/zh/news', '/zh/contact', '/en/news', 'javascript:alert(1)', '/zh/news/anything', '/zh/../en/news'])('rejects an unrelated or unsafe return destination: %s', (href) => {
    expect(safeResourceListHref(href, 'zh')).toBeNull();
  });
  it('uses clean list links in both languages and carries the source on secondary links', () => {
    for (const locale of ['zh', 'en']) {
      const article = `/${locale}/news/example`;
      expect(resourceDetailHref(article, `/${locale}/news?page=4`)).toBe(article);
      const secondary = new URL(resourceDetailHref(article, `/${locale}/news?page=4`, 'related'), 'https://local.test');
      expect(secondary.searchParams.get('returnTo')).toBe(`/${locale}/news?page=4`);
    }
    const href = '/zh/infographics/example';
    expect(resourceDetailHref(href, '/zh/news?q=4700&format=infographic')).toBe(href);
    expect(resourceDetailHref('/en/infographics/example', '/en/news?page=2')).toBe('/en/infographics/example');
    expect(resourceDetailHref('/zh/articles/standalone', '/zh/news')).toBe('/zh/articles/standalone');
  });
  it('remembers the filtered page on a clean infographic URL and still opens old return links', () => {
    const list = '/zh/news?sort=recommended&format=infographic&page=2';
    const detail = '/zh/infographics/example';
    rememberArticleSource(detail, list);
    history.pushState({}, '', detail);
    expect(currentResourceListSource('zh')).toBe(list);
    expect(currentResourceListSource('zh')).toBe(list);
    history.pushState({}, '', detail + '?' + new URLSearchParams({ returnTo: list }));
    expect(currentResourceListSource('zh')).toBe(list);
  });
  it('binds the source list to this detail history entry, including a related article', () => {
    const list = '/zh/news?topic=quality&page=4';
    rememberArticleSource('/zh/news/first', list);
    history.pushState({ __NA: true }, '', '/zh/news/first');
    expect(currentResourceListSource('zh')).toBe(list);
    const entry = history.state;
    rememberArticleSource('/zh/news/second', currentResourceListSource('zh'));
    history.pushState({}, '', '/zh/news/second');
    expect(currentResourceListSource('zh')).toBe(list);
    history.replaceState(entry, '', '/zh/news/first');
    expect(currentResourceListSource('zh')).toBe(list);
    history.pushState({}, '', '/zh/news/first');
    expect(currentResourceListSource('zh')).toBeNull();
  });
  it('honors a legacy direct link and rejects a list in another language', () => {
    history.replaceState({}, '', '/en/news/first?returnTo=%2Fen%2Fnews%3Fpage%3D3');
    expect(currentResourceListSource('en')).toBe('/en/news?page=3');
    rememberArticleSource('/en/news/second', '/zh/news?q=other');
    history.pushState({}, '', '/en/news/second');
    expect(currentResourceListSource('en')).toBeNull();
  });
  it('restores the original list history entry without replacing router state', () => {
    const href = '/zh/news?format=article&page=2';
    saveResourceListPosition(href);
    expect(history.state.__NA).toBe(true);
    expect(takeResourceListRestore(href)?.y).toBe(720);
    expect(takeResourceListRestore('/zh/news?format=infographic')).toBeUndefined();
  });
  it('restores an explicit return after refreshing the detail and starting a fresh list entry', () => {
    const href = '/zh/news?q=refresh&format=article';
    sessionStorage.setItem(`suneng:resource-list-position:${href}`, JSON.stringify({ href, y: 960, savedAt: Date.now() }));
    history.replaceState({ __NA: true }, '', '/zh/news/example');
    requestResourceListRestore(href, true);
    expect(takeResourceListRestore(href)?.y).toBe(960);
    expect(history.state[RESOURCE_LIST_POSITION]?.href).toBe(href);
  });
  it('starts a direct-entry fallback at the top instead of reusing an old list position', () => {
    const href = '/zh/news?format=infographic';
    saveResourceListPosition(href);
    history.replaceState(null, '', '/zh/infographics/example');
    requestResourceListRestore(href, false);
    expect(takeResourceListRestore(href)?.y).toBe(0);
  });
  it('keeps navigation usable when session storage is blocked', () => {
    vi.stubGlobal('sessionStorage', { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } });
    const href = '/zh/news?q=storage-disabled';
    saveResourceListPosition(href);
    requestResourceListRestore(href, true);
    expect(takeResourceListRestore(href)?.y).toBe(720);
  });
});
