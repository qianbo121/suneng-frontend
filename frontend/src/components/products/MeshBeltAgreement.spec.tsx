import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { safeApiGet } from '@/lib/api/client';
import { BeltAgreementTable, PublishedBearingRingArticleLink } from './MeshBeltAgreement';
import specs from './mesh-belt-agreement-data.json';

vi.mock('@/lib/api/client', () => ({ safeApiGet: vi.fn() }));

const published = {
  slug: 'bearing-ring-mesh-belt-quench-temper-supplier-checks',
  titleZh: '小型轴承套圈选厂核对',
  status: 'published',
  isPublished: true,
};

describe('Chinese mesh-belt overview', () => {
  it('downloads the eight published capacities with their qualifiers, case label and original note', () => {
    const overview = renderToStaticMarkup(<BeltAgreementTable />);
    const href = overview.match(/href="(\/downloads\/[^"]+\.csv)"/)?.[1];
    expect(href).toBeDefined();
    const file = new URL(`../../../public${href}`, import.meta.url);
    const [header, ...records] = readFileSync(file, 'utf8').trim().split(/\r?\n/);
    const columns = header.split(',');
    expect(records.pop()).toContain(specs.note);
    expect(records).toHaveLength(specs.rows.length);
    for (const [index, spec] of specs.rows.entries()) {
      const cells = records[index].split(',');
      expect(cells[columns.indexOf('型号或配置')]).toBe(spec.model ?? spec.selectionCode);
      expect(cells[columns.indexOf('处理量')]).toBe(spec.capacity);
      if (spec.caseSlug === 'standard-parts-capacity') {
        expect(cells[columns.indexOf('已公开的处理对象')]).toBe('U 型螺栓等标准件');
      }
    }
  });

  it('labels the screw outputs together with their model, only in the overview table', () => {
    const overview = renderToStaticMarkup(<BeltAgreementTable />);
    const fastener = renderToStaticMarkup(<BeltAgreementTable fasteners />);
    expect(overview).toContain('处理对象</th>');
    const row = overview.match(/<tr\b[^>]*>(?:(?!<\/tr>)[\s\S])*?RCWT-160\/105-9\/6(?:(?!<\/tr>)[\s\S])*?<\/tr>/)?.[0];
    expect(row).toContain('<td>螺丝钉</td>');
    expect(row).toContain('淬火300 kg/h；渗碳150 kg/h');
    expect(overview).not.toContain('套圈');
    expect(fastener).not.toContain('处理对象</th>');
  });

  it('shows the published article with its actual title', async () => {
    vi.mocked(safeApiGet).mockResolvedValue({ data: published, error: null });
    const html = renderToStaticMarkup(await PublishedBearingRingArticleLink());
    expect(html).toContain('href="/zh/news/' + published.slug + '"');
    expect(html).toContain(published.titleZh);
  });

  it.each([
    ['no article', null],
    ['offline', { ...published, status: 'offline' }],
    ['draft', { ...published, status: 'draft', isPublished: false }],
    ['unreleased', { ...published, isPublished: false }],
    ['different page', { ...published, slug: 'different-article' }],
  ])('omits the link for %s', async (_name, item) => {
    vi.mocked(safeApiGet).mockResolvedValue({ data: item, error: null });
    expect(await PublishedBearingRingArticleLink()).toBeNull();
  });

  it('keeps the overview usable if the publication lookup fails', async () => {
    vi.mocked(safeApiGet).mockResolvedValue({ data: null, error: 'Timed out' });
    expect(await PublishedBearingRingArticleLink()).toBeNull();
  });
});
