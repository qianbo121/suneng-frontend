import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import Page, { generateMetadata, generateStaticParams } from '@/app/[locale]/products/detail/[slug]/page';
import CqiPage, * as cqi from '@/app/[locale]/products/detail/[slug]/cqi-9/page';
import ChecklistPage, * as checklist from '@/app/[locale]/products/detail/[slug]/inquiry-checklist/page';
import { isIndustryFurnaceSlug } from '@/components/products/industry-furnace-detail-data';
import { PRODUCT_DETAIL_SLUGS } from './detail-slugs';

const route = vi.hoisted(() => ({ locale: 'zh', path: '/zh' }));
// This isolated renderer has no app server for the asynchronous optional
// news link. Its publication and withdrawal are exercised by MeshBeltAgreement.spec.
vi.mock('@/components/products/MeshBeltAgreement', async (original) => ({
  ...(await original<typeof import('@/components/products/MeshBeltAgreement')>()),
  PublishedBearingRingArticleLink: () => null,
}));
vi.mock('server-only', () => ({}));
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  cache: (fn: unknown) => fn,
}));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: vi.fn() }),
  useParams: () => ({ locale: route.locale }),
  usePathname: () => route.path,
  notFound: () => {
    throw new Error('Not found');
  },
  permanentRedirect: () => {
    throw new Error('Unexpected redirect');
  },
}));

function address(locale: string, slug: string, suffix = '') {
  route.locale = locale;
  route.path = `/${locale}/products/detail/${slug}${suffix}`;
  return { params: Promise.resolve({ locale, slug }) };
}

describe('DEDICATED product routes', () => {
  const products = [...PRODUCT_DETAIL_SLUGS].flatMap((slug) =>
    ['zh', 'en'].map((locale) => ({ locale, slug })),
  );
  it('builds each language and address exactly once', () => {
    expect(generateStaticParams()).toHaveLength(products.length);
    expect(generateStaticParams()).toEqual(expect.arrayContaining(products));
  });

  it.each(products)('renders $locale/$slug at the original address', async ({ locale, slug }) => {
    const props = address(locale, slug);
    const html = renderToStaticMarkup(await Page(props));
    const metadata = await generateMetadata(props);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(metadata.alternates?.canonical).toBe('https://www.jssngyl.cn' + route.path);
    if (isIndustryFurnaceSlug(slug)) {
      expect(html.match(/id="selection"/g)).toHaveLength(1);
      expect(html.match(/id="boundaries"/g)).toHaveLength(1);
    }
    expect(metadata.title).toBeTruthy();
    expect(metadata.description).toBeTruthy();
    expect(html).toMatch(/id="inquiry"|href="[^"]*inquiry/);
  });

  it.each(['zh', 'en'])('keeps the two supplemental pages in %s', async (locale) => {
    for (const [slug, suffix, component, mod] of [
      ['fastener-quench-temper-line', '/cqi-9', CqiPage, cqi],
      ['copper-wire-annealing-line', '/inquiry-checklist', ChecklistPage, checklist],
    ] as const) {
      const props = address(locale, slug, suffix);
      expect(mod.generateStaticParams()).toContainEqual({ locale, slug });
      const html = renderToStaticMarkup(await component(props));
      const metadata = await mod.generateMetadata(props);
      expect(html.match(/<h1\b/g)).toHaveLength(1);
      expect(metadata.alternates?.canonical).toBe('https://www.jssngyl.cn' + route.path);
      await expect(component(address(locale, 'box-furnace', suffix))).rejects.toThrow('Not found');
    }
  });

  it.each([
    ['zh', 'unknown-furnace'],
    ['en', 'unknown-furnace'],
    ['en', 'constructor'],
    ['zh', '__proto__'],
    ['fr', 'pit-furnace'],
  ])('rejects unsupported address %s/%s', async (locale, slug) => {
    const props = address(locale, slug);
    await expect(Page(props)).rejects.toThrow('Not found');
    await expect(generateMetadata(props)).rejects.toThrow('Not found');
  });
});
