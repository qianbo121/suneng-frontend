import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { safeApiGet } from '@/lib/api/client';
import { BeltAgreementTable, PublishedBearingRingArticleLink } from './MeshBeltAgreement';

vi.mock('@/lib/api/client', () => ({ safeApiGet: vi.fn() }));

const published = {
  slug: 'bearing-ring-mesh-belt-quench-temper-supplier-checks',
  titleZh: '小型轴承套圈选厂核对',
  status: 'published',
  isPublished: true,
};

describe('Chinese mesh-belt overview', () => {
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
