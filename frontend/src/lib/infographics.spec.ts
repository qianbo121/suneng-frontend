import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ALUMINUM_TRANSFER_CHECKLIST_SLUG,
  BEARING_RING_INFOGRAPHIC_SLUG,
  CRANKSHAFT_CHECKLIST_SLUG,
  bilingualInfographicSlugs,
} from './news-content-type';
import {
  getInfographic,
  getInfographicCards,
  getInfographicImageSrcSet,
  getInfographicPages,
  infographicResources,
} from './infographics';

describe('ten supplied infographic resources', () => {
  it('keeps the original ten resources and allows further distinct resources', () => {
    expect(infographicResources.map((item) => item.id)).toEqual(
      expect.arrayContaining(Array.from({ length: 10 }, (_, index) => -1000 + index)),
    );
    for (const field of ['id', 'slug', 'image', 'title'] as const) {
      expect(new Set(infographicResources.map((item) => item[field])).size).toBe(
        infographicResources.length,
      );
    }
    expect(getInfographic('mesh-belt-500-screws')?.id).toBe(-1000);
    expect(getInfographic('unknown')).toBeUndefined();
    for (const { slug } of infographicResources) {
      expect(Boolean(getInfographic(slug, 'en'))).toBe(bilingualInfographicSlugs.includes(slug));
    }
    for (const item of infographicResources) {
      expect(item.rows.length).toBeGreaterThan(0);
      expect(item.conditions.length).toBeGreaterThan(0);
      expect(item.paragraphs.length).toBeGreaterThanOrEqual(3);
      if (item.slug !== 'bucket-teeth-liners-furnace-selection') {
        expect(JSON.stringify(item)).not.toMatch(/示意|非(?:项目)?实拍|(?:AI|人工智能)\s*生成/i);
        expect(getInfographicPages(item).every((page) => page.imageAlt.trim().length > 0)).toBe(true);
      }
      expect(item.paragraphs.every((paragraph) => !paragraph.startsWith('#'))).toBe(true);
    }
    expect(
      getInfographicCards().every(
        (item) => item.date === '' && item.viewCount === undefined && item.title.en === '',
      ),
    ).toBe(true);
  });

  it('keeps the agreed transfer interval and the buyer’s acceptance conditions in both languages', () => {
    const chinese = getInfographic(ALUMINUM_TRANSFER_CHECKLIST_SLUG, 'zh')!;
    const english = getInfographic(ALUMINUM_TRANSFER_CHECKLIST_SLUG, 'en')!;
    expect(english.summary).toContain('A composite-cylinder liner line');
    expect(chinese.rows[0].condition).toContain('人工挂钩、脱钩和等待时间不计入这 12 秒');
    expect(english.rows[0].condition).toContain('are not counted in the 12 seconds');
    expect(chinese.paragraphs.join('')).toContain('移动式炉体、固定水槽，料框向下入水');
    expect(english.paragraphs.join(' ')).toContain('a movable furnace body and a fixed water tank');
    expect(chinese.conditions.at(-1)).toContain('换工件或换转移机构时，允许时间按买方工艺重新约定');
    expect(english.conditions.at(-1)).toContain('agree a new allowable transfer time to suit the buyer’s process');
    expect(getInfographic(CRANKSHAFT_CHECKLIST_SLUG, 'zh')!.rows[0].condition).toContain('淬火网带工作区宽 1,200 毫米');
  });

  it('uses the approved Chinese article title for the bearing-ring link and the poster wording in English', () => {
    const articlePath = resolve(process.cwd(), '../docs/seo-geo/mesh-belt-bearing-ring/article.json');
    const article = JSON.parse(readFileSync(articlePath, 'utf8'));
    const chinese = getInfographic(BEARING_RING_INFOGRAPHIC_SLUG, 'zh')!;
    const english = getInfographic(BEARING_RING_INFOGRAPHIC_SLUG, 'en')!;
    expect(chinese.sourceUrl).toBe('/zh/news/' + article.slug);
    expect(chinese.sourceNote).toBe(article.titleZh);
    expect(english.paragraphs.join(' ')).toContain('orientation at quench entry');
  });

  it('declares the actual dimensions of each original poster', () => {
    for (const item of [...infographicResources, ...bilingualInfographicSlugs.map((slug) => getInfographic(slug, 'en')!)].flatMap(getInfographicPages)) {
      const png = readFileSync(resolve(process.cwd(), 'public', item.image.slice(1)));
      expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
      expect(png.readUInt32BE(16)).toBe(item.width);
      expect(png.readUInt32BE(20)).toBe(item.height);
    }
  });

  it('uses the generated display paths for every poster', () => {
    for (const item of [...infographicResources, ...bilingualInfographicSlugs.map((slug) => getInfographic(slug, 'en')!)].flatMap(getInfographicPages)) {
      const base = item.image.slice(0, -'.png'.length);
      expect(getInfographicImageSrcSet(item.image)).toBe(
        `${base}-768w.webp 768w, ${base}-1086w.webp 1086w`,
      );
    }
  });
});
