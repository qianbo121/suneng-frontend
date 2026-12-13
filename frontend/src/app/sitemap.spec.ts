import { describe, expect, it, vi } from 'vitest';
import revisedArticles from '@/lib/news-reviewed-copy.json';
import verifiedRevisions from '@/lib/seo/verified-sitemap-revisions.json';
import infographicBatch from '@/lib/seo/mesh-infographic-indexing.json';
import { infographicResources } from '@/lib/infographics';
import { bilingualInfographicSlugs } from '@/lib/news-content-type';
import { supplierSelectionInfographics } from '@/lib/supplier-selection-infographics';
import { generateMetadata as graphicMetadata } from '@/app/[locale]/infographics/[slug]/page';
import { resolveSitemap } from 'next/dist/build/webpack/loaders/metadata/resolve-route-data';

vi.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
vi.mock('server-only', () => ({}));
vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  cache: <T extends (...args: never[]) => unknown>(fn: T) => fn,
}));

vi.mock('@/lib/api/news', () => ({
  getAllNewsForDecisionCenter: vi.fn(async () => ({
    data: [
      {
        id: 3,
        categoryId: 1,
        slug: 'translated-news',
        titleZh: '已翻译',
        titleEn: 'Translated news',
        contentEn: '<p>Complete English.</p>',
        publishDate: '2026-06-01T00:00:00Z',
        englishContentUpdatedAt: '2026-10-20T12:00:00Z',
        status: 'published',
        isPublished: true,
      },
      {
        id: 21,
        categoryId: 1,
        titleZh: revisedArticles['21'].titleZh,
        slug: revisedArticles['21'].slug,
        publishDate: '2026-06-01T00:00:00.000Z',
        status: 'published',
        isPublished: true,
      },
      {
        id: 1,
        categoryId: 1,
        titleZh: '标准新闻',
        titleEn: 'Only a title, no English body',
        slug: 'canonical-news',
        publishDate: '2026-06-01T00:00:00.000Z',
        contentUpdatedAt: '2026-07-01T00:00:00.000Z',
        status: 'published',
        isPublished: true,
      },
      {
        id: 2,
        categoryId: 1,
        titleZh: '重复新闻',
        slug: 'jiang-su-su-neng-gong-ye-lu-tui-huo-gu-rong-sheng-chan-xian-zhu-li-gang-cai-shen-jia-gong-1',
        publishDate: '2026-06-02T00:00:00.000Z',
        status: 'published',
        isPublished: true,
      },
    ],
    error: null,
  })),
}));

import buildSitemap from '@/app/sitemap';
import { getAllNewsForDecisionCenter } from '@/lib/api/news';
import { approvedProcurementPages } from '@/lib/approved-procurement-pages';

import { FURNACE_RENOVATION_OVERHAUL_SEO, PRODUCT_DETAIL_SEO } from '@/lib/seo/page-data';
import { APPROVED_GUIDE_PATHS, APPROVED_PROCUREMENT_PATHS, ENGLISH_EQUIPMENT_PROCUREMENT_PATH, isWithdrawnTechnicalPath } from '@/lib/publication-scope';
import { REVIEWED_PUBLIC_CASES } from '@/lib/cases/public-case-allowlist';

const site = 'https://www.jssngyl.cn';
// Only owner-approved case pages may appear, plus the index of each locale that has one.
const APPROVED_CASE_URLS = [
  ...REVIEWED_PUBLIC_CASES.flatMap((item) => [
    `${site}/zh/case/${item.slug}`,
    ...(item.english ? [`${site}/en/case/${item.slug}`] : []),
  ]),
  ...(REVIEWED_PUBLIC_CASES.length ? [`${site}/zh/case`] : []),
  ...(REVIEWED_PUBLIC_CASES.some((item) => item.english) ? [`${site}/en/case`] : []),
].sort();
const casePathUrls = (urls: string[]) =>
  urls.filter((url) => /^\/(zh|en)\/case(\/|$)/.test(new URL(url).pathname)).sort();

const DEEP_CRAWL_TARGETS = [
  '/zh/articles/gongye-lu-baojia-canshu',
  `/zh/news/${revisedArticles['21'].slug}`,
  '/zh/solutions/rechuli-lu-gaizao-fengxian-zhouqi',
  '/zh/solutions/rechuli-lu-dian-gai-ran-yure-huishou',
  '/zh/solutions/rechuli-lu-kongzhi-xitong-shengji',
  '/zh/solutions/rechuli-lu-luchen-fanxin',
  '/zh/solutions/rechuli-lu-tingchan-chongqi-banqian-fuchan',
  '/zh/solutions/rechuli-lu-wendu-bujun-zhenggai',
  '/zh/case/anonymous-tsingshan-1250-renovation',
  '/zh/case/stainless-strip-annealing-supply-scope',
  '/zh/case/jining-support-roller-heat-treatment-line',
  '/zh/products/detail/annealing-solution-line',
  '/zh/products/detail/bell-furnace',
  '/zh/products/detail/box-furnace',
  '/zh/products/detail/copper-wire-annealing-line',
  '/zh/products/detail/mesh-belt-furnace',
  '/zh/products/detail/pit-furnace',
  '/zh/products/detail/pusher-furnace',
  '/zh/products/detail/roller-hearth-furnace',
  '/zh/products/detail/roller-mesh-belt-line',
  '/zh/products/detail/rotary-hearth-furnace',
  '/zh/products/detail/trolley-furnace',
  '/zh/service/furnace-renovation-overhaul',
  '/zh/solutions/continuous-heat-treatment-line',
  '/zh/solutions/jiangsu-gongye-lu-changjia',
  '/zh/solutions/rechuli-lu-changjia',
];

describe('sitemap freshness signals', () => {
  it('dates both new Chinese articles independently from their public timestamps in Beijing', async () => {
    const times = ['2026-11-03T15:59:59Z', '2026-11-03T16:00:01Z'];
    const news = infographicBatch.newChineseArticleSlugs.map((slug, index) => ({
      id: index + 100, categoryId: 2, titleZh: slug, slug, publishDate: times[index],
      isPublished: true, status: 'published' as const,
    }));
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValueOnce({ data: news, error: null });
    const entries = await buildSitemap();
    for (const [index, item] of news.entries()) {
      const zh = site + '/zh/news/' + item.slug;
      const entry = entries.find((row) => row.url === zh);
      expect(entry?.lastModified).toBe(['2026-11-03', '2026-11-04'][index]);
      expect(entry?.alternates?.languages).toEqual({ 'zh-CN': zh, 'x-default': zh });
      expect(entries.some((row) => row.url === site + '/en/news/' + item.slug)).toBe(false);
    }
  });

  it('publishes the 18 Chinese graphics and dates the four bilingual article URLs at the Beijing day boundary', async () => {
    const day = '2026-12-08';
    const slugs = infographicResources.filter((item) =>
      !bilingualInfographicSlugs.includes(item.slug) && !infographicBatch.supplierSelectionSlugs.includes(item.slug)
    ).map((item) => item.slug);
    const graphics = slugs.map((slug) => '/zh/infographics/' + slug);
    const articles = infographicBatch.articleSlugs.flatMap((slug) => ['zh', 'en'].map((locale) => '/' + locale + '/news/' + slug));
    const paths = [...graphics, ...articles];
    const ledger: Record<string, { modifiedOn: string; sourceCommit: string; modifiedOnOffset?: string }> = verifiedRevisions;
    const saved = new Map(paths.map((path) => [path, ledger[path]]));
    const news = infographicBatch.articleSlugs.map((slug, id) => ({ slug, id, categoryId: 1, titleZh: slug,
      titleEn: slug, contentEn: '<p>English</p>', publishDate: '2026-11-22', isPublished: true, status: 'published' as const }));
    const read = async () => {
      vi.mocked(getAllNewsForDecisionCenter).mockResolvedValueOnce({ data: news, error: null });
      return buildSitemap();
    };
    try {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date('2026-12-07T15:59:59Z'));
      for (const path of graphics) delete ledger[path];
      const baseline = await read();
      for (const path of paths) ledger[path] = { modifiedOn: day, sourceCommit: 'a'.repeat(40), modifiedOnOffset: '+08:00' };
      expect((await read()).some((entry) => graphics.includes(new URL(entry.url).pathname))).toBe(false);
      vi.setSystemTime(new Date('2026-12-07T16:00:00Z'));
      const sitemap = await read();
      expect(infographicBatch.slugs).toEqual(slugs);
      expect(slugs).toHaveLength(18);
      expect(articles).toHaveLength(4);
      expect(sitemap.filter((entry) => !graphics.includes(new URL(entry.url).pathname))).toEqual(baseline.map((entry) =>
        articles.includes(new URL(entry.url).pathname) ? { ...entry, lastModified: day } : entry));
      expect(sitemap.filter((entry) => articles.includes(new URL(entry.url).pathname))).toHaveLength(4);
      const added = sitemap.filter((entry) => graphics.includes(new URL(entry.url).pathname));
      expect(added.map((entry) => entry.url)).toEqual(graphics.map((path) => site + path));
      for (const entry of added) {
        expect(entry.lastModified).toBe(day);
        expect(entry.alternates?.languages).toEqual({ 'zh-CN': entry.url, 'x-default': entry.url });
      }
      vi.setSystemTime(new Date('2026-12-11T05:00:00Z'));
      // Later releases may update other pages between these two reads.
      const batch = (entries: typeof sitemap) => entries.filter(entry => paths.includes(new URL(entry.url).pathname));
      expect(batch(await read())).toEqual(batch(sitemap));
    } finally {
      for (const [path, row] of saved) {
        if (row) ledger[path] = row;
        else delete ledger[path];
      }
      vi.useRealTimers();
    }
  });
  it('lists each approved Chinese supplier guide on publication and uses only its own confirmed release day', async (context) => {
    const slugs = supplierSelectionInfographics.map((guide) => guide.slug);
    expect(infographicBatch.supplierSelectionSlugs).toEqual(slugs);
    const paths = slugs.map((slug) => '/zh/infographics/' + slug);
    const ledger: Record<string, { modifiedOn: string; sourceCommit: string; modifiedOnOffset?: string }> = verifiedRevisions;
    const saved = paths.map((path) => ledger[path]);
    context.onTestFinished(() => {
      paths.forEach((path, i) => { if (saved[i]) ledger[path] = saved[i]; else delete ledger[path]; });
      vi.unstubAllEnvs();
      vi.useRealTimers();
    });
    vi.stubEnv('SITE_NOINDEX', 'false');
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-16T02:00:00+08:00'));
    paths.forEach((path) => { delete ledger[path]; });
    const undated = await buildSitemap();
    for (const [i, slug] of slugs.entries()) {
      const url = site + paths[i];
      const matching = undated.filter((entry) => entry.url === url);
      expect(matching).toHaveLength(1);
      expect(matching[0]).not.toHaveProperty('lastModified');
      expect(matching[0].alternates?.languages).toEqual({ 'zh-CN': url, 'x-default': url });
      expect(undated.some((entry) => entry.url === site + '/en/infographics/' + slug)).toBe(false);
      const metadata = await graphicMetadata({ params: Promise.resolve({ locale: 'zh', slug }) });
      expect(metadata.robots).toMatchObject({ index: true, follow: true });
      expect(metadata.alternates?.canonical).toBe(url);
    }
    for (const [i, path] of paths.entries()) {
      ledger[path] = { modifiedOn: ['2026-12-13', '2026-12-14', '2026-12-15'][i], sourceCommit: 'a'.repeat(40), modifiedOnOffset: '+08:00' };
    }
    const dated = await buildSitemap();
    expect(dated).toEqual(undated.map((entry) => {
      const path = new URL(entry.url).pathname;
      return paths.includes(path) ? { ...entry, lastModified: ledger[path].modifiedOn } : entry;
    }));
  });
  it('keeps a verified Chinese product date out of the independently maintained English page', async () => {
    const productSeo = PRODUCT_DETAIL_SEO['pusher-furnace'];
    const previous = productSeo.modifiedTime;
    try {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-11-19T00:00:00Z'));
      productSeo.modifiedTime = '2026-11-18T12:34:56Z';
      const entries = new Map((await buildSitemap()).map((entry) => [entry.url, entry]));
      expect(entries.get(`${site}/zh/products/detail/pusher-furnace`)?.lastModified).toEqual(
        new Date(productSeo.modifiedTime),
      );
      expect(entries.get(`${site}/en/products/detail/pusher-furnace`)?.lastModified).toBe('2026-11-14');
    } finally {
      vi.useRealTimers();
      if (previous === undefined) delete productSeo.modifiedTime;
      else productSeo.modifiedTime = previous;
    }
  });

  it.each(['not-a-date', '2999-01-01'])('omits invalid or future product and guide dates: %s', async (date) => {
    const productSeo = PRODUCT_DETAIL_SEO['pusher-furnace'];
    const previousProductDate = productSeo.modifiedTime;
    const previousGuideDate = FURNACE_RENOVATION_OVERHAUL_SEO.modifiedTime;
    try {
      vi.useFakeTimers();
      vi.setSystemTime(new Date('2026-06-01T00:00:00Z'));
      productSeo.modifiedTime = date;
      FURNACE_RENOVATION_OVERHAUL_SEO.modifiedTime = date;
      const entries = new Map((await buildSitemap()).map((entry) => [entry.url, entry]));
      for (const path of ['/zh/products/detail/pusher-furnace', '/zh/service/furnace-renovation-overhaul']) {
        expect(entries.has(site + path)).toBe(true);
        expect(entries.get(site + path)).not.toHaveProperty('lastModified');
      }
    } finally {
      vi.useRealTimers();
      if (previousProductDate === undefined) delete productSeo.modifiedTime;
      else productSeo.modifiedTime = previousProductDate;
      FURNACE_RENOVATION_OVERHAUL_SEO.modifiedTime = previousGuideDate;
    }
  });

  it('retains real modification dates for live pages and omits withdrawn guides', async (context) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    context.onTestFinished(() => { vi.useRealTimers(); });
    vi.setSystemTime(new Date('2026-12-03T03:30:00+08:00'));
    const entries = await buildSitemap();
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));
    for (const [path, day] of [
      ['/en', '2026-12-02'], ['/zh/products', '2026-11-21'],
      ['/zh/products/detail/mesh-belt-furnace', '2026-12-03'], ['/en/about', '2026-12-03'],
      ['/zh/products/detail/pusher-furnace', '2026-11-09'],
      ['/zh/products/detail/copper-wire-annealing-line', '2026-11-14'],
    ]) {
      expect(byUrl.get(site + path)?.lastModified, path).toBe(day);
    }
    expect(
      byUrl.get('https://www.jssngyl.cn/zh/service/furnace-renovation-overhaul')?.lastModified,
    ).toEqual(new Date(FURNACE_RENOVATION_OVERHAUL_SEO.modifiedTime));
    expect(
      byUrl.get('https://www.jssngyl.cn/zh/solutions/continuous-heat-treatment-line')?.lastModified,
    ).toBe('2026-10-21');
    expect(
      entries
        .filter((entry) => /\/(articles|solutions)(\/|$)/.test(new URL(entry.url).pathname))
        .map((entry) => new URL(entry.url).pathname)
        .sort(),
    ).toEqual([...APPROVED_GUIDE_PATHS, ...[...APPROVED_GUIDE_PATHS].map(path => path.replace('/zh/', '/en/')), ...APPROVED_PROCUREMENT_PATHS, ENGLISH_EQUIPMENT_PROCUREMENT_PATH].filter((path) => /\/(articles|solutions)\//.test(path)).sort());
    expect(casePathUrls(entries.map((entry) => entry.url))).toEqual(APPROVED_CASE_URLS);
  });

  it('rejects shared dates without exact page-level evidence, including a simulated mass refresh', async () => {
    const entries = await buildSitemap();
    const pageSpecificUrls = new Set([
      ...[...APPROVED_GUIDE_PATHS].map((path) => site + path),
      'https://www.jssngyl.cn/zh',
      'https://www.jssngyl.cn/zh/articles/gongye-lu-baojia-canshu',
      'https://www.jssngyl.cn/zh/articles/laojiu-rechuli-lu-daxiu-haishi-maixin',
      'https://www.jssngyl.cn/zh/solutions/continuous-heat-treatment-line',
      'https://www.jssngyl.cn/zh/case/anonymous-tsingshan-1250-renovation',
      'https://www.jssngyl.cn/zh/case/jining-support-roller-heat-treatment-line',
      'https://www.jssngyl.cn/zh/case/stainless-strip-annealing-supply-scope',
      'https://www.jssngyl.cn/zh/products/detail/trolley-furnace',
    ]);
    const sharedDateRegressions = (items: typeof entries) => {
      const sharedDates = new Map<string, string[]>();
      for (const entry of items) {
        const evidence = (verifiedRevisions as Record<string, { modifiedOn: string }>)[new URL(entry.url).pathname];
        if (
          !entry.lastModified ||
          (evidence && entry.lastModified === evidence.modifiedOn) ||
          pageSpecificUrls.has(entry.url) ||
          entry.url.includes('/zh/news/')
        ) {
          continue;
        }

        const timestamp = new Date(entry.lastModified).toISOString();
        sharedDates.set(timestamp, [...(sharedDates.get(timestamp) ?? []), entry.url]);
      }
      return [...sharedDates.entries()].filter(([, urls]) => urls.length >= 3);
    };

    expect(sharedDateRegressions(entries)).toEqual([]);
    const massRefreshPaths = new Set([
      '/en/products/detail/box-furnace',
      '/en/products/detail/pit-furnace',
      '/zh/products/detail/box-furnace',
    ]);
    const massRefresh = entries.map((entry) => massRefreshPaths.has(new URL(entry.url).pathname)
      ? { ...entry, lastModified: '2026-10-19' } : entry);
    expect(sharedDateRegressions(massRefresh)).toHaveLength(1);
  });

  it('emits the independently verified dates with day precision and no English inheritance', async (context) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    context.onTestFinished(() => { vi.useRealTimers(); });
    vi.setSystemTime(Math.max(...Object.values(verifiedRevisions).map(({ modifiedOn }) => Date.parse(modifiedOn))));
    const articleSlugs = new Set(Object.keys(verifiedRevisions)
      .filter((path) => /^\/(zh|en)\/news\//.test(path))
      .map((path) => path.split('/')[3]));
    vi.mocked(getAllNewsForDecisionCenter).mockResolvedValueOnce({
      data: Array.from(articleSlugs, (slug, id) => ({
        slug, id, categoryId: 1, titleZh: slug, titleEn: slug, contentEn: '<p>Published.</p>',
        publishDate: '2026-09-01', status: 'published', isPublished: true,
      })),
      error: null,
    });
    const entries = new Map((await buildSitemap()).map((entry) => [new URL(entry.url).pathname, entry]));
    const xml = resolveSitemap([...entries.values()]);
    for (const [path, revision] of Object.entries(verifiedRevisions)) {
      expect(entries.has(path), path).toBe(true);
      expect(entries.get(path)?.lastModified, path).toBe(revision.modifiedOn);
      const block = xml.split('<url>').find((part) => part.includes(`<loc>${site}${path}</loc>`));
      expect(block, path).toContain(`<lastmod>${revision.modifiedOn}</lastmod>`);
    }
    expect(entries.get('/zh/products/detail/pusher-furnace')?.lastModified).toBe('2026-11-09');
    expect(entries.get('/en/products/detail/pusher-furnace')?.lastModified).toBe('2026-11-14');
  });

  it('does not refresh recorded dates when built again on a later day', async () => {
    vi.useFakeTimers();
    try {
      const latestRevision = Math.max(...Object.values(verifiedRevisions).map(({ modifiedOn }) => Date.parse(modifiedOn)));
      vi.setSystemTime(latestRevision);
      const first = await buildSitemap();
      vi.setSystemTime(latestRevision + 24 * 60 * 60 * 1000);
      expect(await buildSitemap()).toEqual(first);
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps live deep-crawl targets while excluding retired technical paths', async () => {
    const urls = new Set((await buildSitemap()).map((x) => x.url));
    expect(DEEP_CRAWL_TARGETS).toHaveLength(26);
    for (const path of DEEP_CRAWL_TARGETS)
      expect(urls.has('https://www.jssngyl.cn' + path), path).toBe(!isWithdrawnTechnicalPath(path));
  });

  it('includes the English news hub while excluding empty strength routes and the duplicate news slug', async () => {
    const entries = await buildSitemap();
    const byUrl = new Map(entries.map((entry) => [entry.url, entry]));

    expect(byUrl.has('https://www.jssngyl.cn/en/news')).toBe(true);
    expect(byUrl.has('https://www.jssngyl.cn/en/news/canonical-news')).toBe(false);
    expect(byUrl.has('https://www.jssngyl.cn/zh/strength')).toBe(false);
    expect(byUrl.has('https://www.jssngyl.cn/zh/strength/certificates')).toBe(false);
    expect(
      byUrl.has(
        'https://www.jssngyl.cn/zh/news/jiang-su-su-neng-gong-ye-lu-tui-huo-gu-rong-sheng-chan-xian-zhu-li-gang-cai-shen-jia-gong-1',
      ),
    ).toBe(false);
    expect(byUrl.get('https://www.jssngyl.cn/zh/news/canonical-news')?.lastModified).toEqual(
      new Date('2026-10-19T13:53:16Z'),
    );
  });
});

it('excludes unapproved guides and unavailable English alternates', async () => {
  const entries = await buildSitemap();
  expect(entries.length).toBeGreaterThan(20);
  for (const entry of entries) {
    expect(isWithdrawnTechnicalPath(entry.url)).toBe(false);
    for (const target of Object.values(entry.alternates?.languages ?? {}))
      expect(isWithdrawnTechnicalPath(String(target))).toBe(false);
  }
});

it('includes all four additional furnaces in both languages with reciprocal addresses', async () => {
  const sitemap = await buildSitemap();
  for (const slug of [
    'shovel-furnace',
    'walking-beam-furnace',
    'elevator-hearth-furnace',
    'gas-nitriding-furnace',
  ]) {
    const zh = sitemap.find((item) => item.url.endsWith(`/zh/products/detail/${slug}`));
    const en = sitemap.find((item) => item.url.endsWith(`/en/products/detail/${slug}`));
    expect(zh, slug).toBeDefined();
    expect(en, slug).toBeDefined();
    expect(zh?.alternates?.languages).toEqual(en?.alternates?.languages);
    expect(zh?.alternates?.languages?.['zh-CN']).toBe(zh?.url);
    expect(en?.alternates?.languages?.['en-US']).toBe(en?.url);
  }
});

it('lists all four fork furnace gallery images in display order for both languages', async () => {
  const entries = await buildSitemap();
  const images = (locale: string) => entries.find((entry) =>
    entry.url.endsWith(`/${locale}/products/detail/shovel-furnace`))?.images?.map((url) => new URL(url).pathname);
  const expected = [
    '/images/products/shovel-furnace/fork-quench-series/01-overview-white-six-forks-v2.webp',
    '/images/products/shovel-furnace/fork-quench-series/02-loading-clean-v2.webp',
    '/images/products/shovel-furnace/fork-quench-series/03-front-quench-clean-v2.webp',
    '/images/products/shovel-furnace/fork-quench-series/04-workshop-side-six-forks.webp',
  ];
  expect(images('zh')).toEqual(expected);
  expect(images('en')).toEqual(expected);
});

it('emits reciprocal English news addresses only for complete translations with the English edit date', async () => {
  const entries = await buildSitemap();
  const en = entries.find((entry) => entry.url.endsWith('/en/news/translated-news'));
  const zh = entries.find((entry) => entry.url.endsWith('/zh/news/translated-news'));
  expect(en).toBeDefined();
  expect(en?.alternates).toEqual(zh?.alternates);
  expect(en?.lastModified).toEqual(new Date('2026-10-20T12:00:00Z'));
  expect(zh?.lastModified).toEqual(new Date('2026-10-19T13:53:16Z'));
});

it('lists only approved cases and guides without pagination or withdrawn alternates', async () => {
  const entries = await buildSitemap();
  expect(entries.some((x) => x.url.endsWith('/en/news'))).toBe(true);
  expect(
    entries
      .filter((x) => /\/articles(\/|\?|$)/.test(x.url))
      .map((x) => new URL(x.url).pathname)
      .sort(),
  ).toEqual([...APPROVED_GUIDE_PATHS, ...[...APPROVED_GUIDE_PATHS].map(path => path.replace('/zh/', '/en/')), ...APPROVED_PROCUREMENT_PATHS, ENGLISH_EQUIPMENT_PROCUREMENT_PATH].filter((path) => path.includes('/articles/')).sort());
  expect(entries.some((x) => /\/case\?/.test(x.url))).toBe(false);
  expect(casePathUrls(entries.map((x) => x.url))).toEqual(APPROVED_CASE_URLS);
  for (const entry of entries)
    for (const url of Object.values(entry.alternates?.languages ?? {}))
      expect(isWithdrawnTechnicalPath(String(url)), `${entry.url} -> ${url}`).toBe(false);
});

it('includes reciprocal language links for the completed English service pages', async () => {
  const sitemap = await buildSitemap();
  const paths = [
    '/service',
    '/service/furnace-renovation-overhaul',
    '/service/furnace-relocation-restart',
    '/service/installation-after-sales',
    '/service/selection-retrofit-guide',
  ];
  for (const path of paths) {
    const zh = `https://www.jssngyl.cn/zh${path}`;
    const en = `https://www.jssngyl.cn/en${path}`;
    for (const url of [zh, en]) {
      const entries = sitemap.filter((entry) => entry.url === url);
      expect(entries).toHaveLength(1);
      expect(entries[0].alternates?.languages).toEqual({ 'zh-CN': zh, 'en-US': en, 'x-default': zh });
    }
  }
});

it('includes reciprocal language links for the eight completed English production lines', async () => {
  const sitemap = await buildSitemap();
  const slugs = [
    'track-shoe-press-quench-line', 'forging-waste-heat-qt-line',
    'fastener-quench-temper-line', 'mesh-belt-carbonitriding-line',
    'multi-furnace-quench-cell', 'aluminum-solution-aging-line',
    'aluminum-forging-heating-line', 'cylinder-curing-line',
  ];
  for (const slug of slugs) {
    const zh = `https://www.jssngyl.cn/zh/products/detail/${slug}`;
    const en = `https://www.jssngyl.cn/en/products/detail/${slug}`;
    for (const url of [zh, en]) {
      const entries = sitemap.filter((entry) => entry.url === url);
      expect(entries).toHaveLength(1);
      expect(entries[0].alternates?.languages).toEqual({ 'zh-CN': zh, 'en-US': en, 'x-default': zh });
    }
  }
});

it('includes the bilingual equipment guide and the Chinese parts guide with their approved dates', async () => {
  const entries = await buildSitemap();
  for (const pathname of APPROVED_PROCUREMENT_PATHS) {
    const matching = entries.filter((entry) => new URL(entry.url).pathname === pathname);
    expect(matching).toHaveLength(1);
    expect(matching[0].alternates?.languages).toEqual({
      'en-US': site + pathname.replace('/zh/', '/en/'),
      'zh-CN': 'https://www.jssngyl.cn' + pathname,
      'x-default': 'https://www.jssngyl.cn' + pathname,
    });
    expect(matching[0].lastModified).toEqual(
      pathname === approvedProcurementPages.equipment.path
        ? new Date(approvedProcurementPages.equipment.publishedModifiedAt)
        : '2026-11-14',
    );
    expect(entries.some((entry) => new URL(entry.url).pathname === pathname.replace('/zh/', '/en/'))).toBe(true);
  }
});


it('omits redirect-only company routes and their alternates while keeping both about pages', async () => {
  const entries = await buildSitemap();
  const redirectUrls = ['zh', 'en'].flatMap((locale) =>
    ['/partner', '/strength/honors', '/contact'].map((path) => `${site}/${locale}${path}`),
  );
  for (const entry of entries) {
    expect(redirectUrls).not.toContain(entry.url);
    for (const alternate of Object.values(entry.alternates?.languages ?? {})) {
      expect(redirectUrls).not.toContain(alternate);
    }
  }
  for (const locale of ['zh', 'en']) {
    const about = entries.filter((entry) => entry.url === `${site}/${locale}/about`);
    expect(about).toHaveLength(1);
    expect(about[0].alternates?.languages).toEqual({
      'zh-CN': `${site}/zh/about`,
      'en-US': `${site}/en/about`,
      'x-default': `${site}/zh/about`,
    });
  }
});
