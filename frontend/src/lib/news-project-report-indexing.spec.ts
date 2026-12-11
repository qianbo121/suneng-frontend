import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateMetadata } from '@/app/[locale]/news/(list)/page';
import type { Locale } from '@/types/site';

const { readResources } = vi.hoisted(() => ({ readResources: vi.fn() }));
vi.mock('@/lib/news-decision-center.server', () => ({ getNewsResourceListData: readResources }));
vi.mock('@/components/news/NewsListRoute', () => ({ NewsListRoute: vi.fn() }));

function metadata(locale: Locale, filters: Record<string, string | undefined> = {}) {
  return generateMetadata({
    params: Promise.resolve({ locale }),
    searchParams: Promise.resolve({ format: 'project-report', ...filters }),
  });
}

afterEach(() => {
  readResources.mockReset();
  vi.unstubAllEnvs();
});

describe('public project report section', () => {
  it.each(['zh', 'en'] as const)('indexes the populated %s section at its own canonical URL', async (locale) => {
    readResources.mockResolvedValue({ data: [{ contentType: 'project-report' }] });
    vi.stubEnv('SITE_NOINDEX', 'false');
    const result = await metadata(locale);
    expect(result.robots).toEqual({ index: true, follow: true });
    expect(result.alternates?.canonical).toMatch(new RegExp('/' + locale + '/news\\?format=project-report$'));
    expect(result.alternates?.languages?.['en-US']).toMatch(/\/en\/news\?format=project-report$/);
    expect(result.alternates?.languages?.['zh-CN']).toMatch(/\/zh\/news\?format=project-report$/);
  });

  it('retains the preview restriction even with published reports', async () => {
    readResources.mockResolvedValue({ data: [{ contentType: 'project-report' }] });
    vi.stubEnv('SITE_NOINDEX', 'true');
    expect((await metadata('zh')).robots).toEqual({ index: false, follow: false });
  });

  it('keeps the section out of the index before the first report', async () => {
    readResources.mockResolvedValue({ data: [{ contentType: 'article' }] });
    vi.stubEnv('SITE_NOINDEX', 'false');
    expect((await metadata('en')).robots).toMatchObject({ index: false });
  });

  it.each([{ q: 'KFM' }, { sort: 'recommended' }, { page: '2' }, { format: 'infographic' }])(
    'preserves the existing rule for filtered or paginated views %o', async (filters) => {
      vi.stubEnv('SITE_NOINDEX', 'false');
      expect((await metadata('zh', filters)).robots).toMatchObject({ index: false });
      expect(readResources).not.toHaveBeenCalled();
    },
  );
});
