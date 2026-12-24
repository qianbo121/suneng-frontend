import former from '../../tests/fixtures/former-english-news-fingerprints.json';
import records from '../../tests/fixtures/news-migration-public-sources-20260910.json';
import originalSources from '../../tests/fixtures/english-news-chinese-source-fields.json';
import { applyReviewedNewsCopy } from './news-reviewed-copy';
import { expect, it } from 'vitest';
import migrated from '../../tests/fixtures/news-migration-fingerprints.json';
import translations from './english-news-copy.json';
import sourceIndex from './english-news-index.json';
import { applyEnglishNewsCopy } from './english-news';
import { getNewsRouteResolution } from './news-route-guard';
import type { NewsApiItem } from '@/types/news';

it('does not keep runtime copies or fallback routes for the 120 migrated and 9 other records', () => {
  expect(Object.keys(migrated)).toHaveLength(120);
  expect(Object.keys(former)).toEqual([11, 12, 13, 14, 15, 16, 17, 18, 109].map(String));
  expect(Object.keys({ ...migrated, ...former })).toHaveLength(129);
  expect(translations).toEqual({});
  expect(sourceIndex).toEqual({});
});

it.each(records.filter(row => row.id >= 11 && row.id <= 18))(
  'republishing the unchanged Chinese article $id cannot bring back a retired translation',
  async (item) => {
    const entry = former[String(item.id) as keyof typeof former];
    const row = { ...item, slug: entry.slug, titleEn: null, contentEn: null, isPublished: true, status: 'published' } as NewsApiItem;
    const reviewed = await applyReviewedNewsCopy(row);
    expect(await applyEnglishNewsCopy(reviewed)).toBe(reviewed);
    const fetchArticle = async () => Response.json({ data: row });
    expect(await getNewsRouteResolution('/zh/news/' + row.slug, 'https://example.invalid', fetchArticle)).toEqual({ availability: 'available' });
    expect(await getNewsRouteResolution('/en/news/' + row.slug, 'https://example.invalid', fetchArticle)).toEqual({ availability: 'missing' });
  },
);

it('keeps only the CMS edition of article 109, including later replacements and withdrawal', async () => {
  const row = {
    ...originalSources['109'], id: 109, slug: former['109'].slug, status: 'published', isPublished: true,
    titleEn: 'A CMS title', summaryEn: 'A CMS summary', contentEn: '<p>A CMS body.</p>',
  } as NewsApiItem;
  for (const current of [row, { ...row, summaryEn: 'Later summary', contentEn: '<p>Later body</p>' }]) {
    expect(await applyEnglishNewsCopy(current)).toBe(current);
    expect(await getNewsRouteResolution('/en/news/' + row.slug, 'https://example.invalid',
      async () => Response.json({data: current}))).toEqual({ availability: 'available' });
  }
  const missing = { ...row, titleEn: '', contentEn: '' };
  expect(await applyEnglishNewsCopy(missing)).toBe(missing);
  expect(await getNewsRouteResolution('/en/news/' + row.slug, 'https://example.invalid',
    async () => Response.json({data: missing}))).toEqual({ availability: 'missing' });
});

it.each(Object.entries(migrated))('serves CMS English only for migrated article %s', async (key, entry) => {
  const row = {
    id: Number(key), slug: entry.slug, titleZh: '改过的中文', status: 'published', isPublished: true,
    titleEn: 'Reviewed title', contentEn: '<p>Reviewed body.</p>', englishContentUpdatedAt: entry.translatedAt,
  } as NewsApiItem;
  const resolve = (item: NewsApiItem, slug = item.slug) => getNewsRouteResolution(
    '/en/news/' + slug, 'https://example.invalid', async () => Response.json({ data: item }),
  );
  expect(await applyEnglishNewsCopy(row)).toBe(row);
  expect(await resolve(row)).toEqual({ availability: 'available' });
  expect(await resolve(row, key)).toEqual({ availability: 'available', redirectPath: '/en/news/' + entry.slug });
  for (const missing of [{ ...row, isPublished: false }, { ...row, titleEn: '' }, { ...row, contentEn: '<p></p>' }]) {
    expect(await applyEnglishNewsCopy(missing)).toBe(missing);
    expect(await resolve(missing)).toEqual({ availability: 'missing' });
  }
});
