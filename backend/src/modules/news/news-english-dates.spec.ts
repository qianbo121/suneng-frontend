import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { Prisma, PublishStatus } from '@prisma/client';

import { CreateNewsDto } from '@/modules/news/dto/create-news.dto';
import { UpdateNewsDto } from '@/modules/news/dto/update-news.dto';
import { NewsService } from '@/modules/news/news.service';

jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: { sanitize: (value: string) => value },
}));

const translation = {
  englishContentUpdatedAt: '2026-09-15T02:52:20.962782+00:00',
  englishSourceDate: { label: 'Source updated', date: '2026-09-04' },
  englishCoverImage: '/images/news/resources-en/95-cover.webp',
};
const parse = (
  body: object,
  metatype: typeof UpdateNewsDto | typeof CreateNewsDto = UpdateNewsDto,
) =>
  new ValidationPipe({
    transform: true,
    whitelist: true,
    transformOptions: { enableImplicitConversion: true },
    forbidUnknownValues: false,
  }).transform(body, { type: 'body', metatype });

function fixture() {
  const record = {
    id: 95,
    slug: 'legacy',
    status: PublishStatus.published,
    isPublished: true,
    publishDate: new Date('2026-09-01T00:00:00Z'),
    contentUpdatedAt: new Date('2026-09-10T00:00:00Z'),
    titleZh: '原稿',
  };
  const news = {
    findUnique: jest.fn().mockResolvedValue(record),
    findFirst: jest.fn(({ where }) => (where.status === PublishStatus.published ? record : null)),
    update: jest.fn().mockImplementation(({ data }) => Object.assign(record, data)),
    create: jest.fn().mockImplementation(({ data }) => data),
  };
  const service = new NewsService(
    { news } as never,
    { getDefaultCategoryId: async () => 1 } as never,
    {} as never,
  );
  return { news, service };
}

describe('English news date preservation', () => {
  const rollback = {
    titleEn: null,
    contentEn: null,
    summaryEn: null,
    seoDescriptionEn: null,
    seoKeywordsEn: null,
    seoTitleEn: null,
    englishContentUpdatedAt: null,
    englishSourceDate: null,
    englishCoverImage: null,
  };

  it('keeps the Chinese date when reverting a dated translation through the service', async () => {
    const { service, news } = fixture();
    await service.update(
      95,
      await parse({ ...translation, titleEn: 'Reviewed', contentEn: 'Copy' }),
    );
    const result = await service.update(95, await parse(rollback));
    expect(news.update.mock.calls[1][0].data).not.toHaveProperty('contentUpdatedAt');
    expect(result.contentUpdatedAt).toEqual(new Date('2026-09-10T00:00:00Z'));
  });

  it.each([{ titleZh: '中文新稿' }, { seoTitleZh: '搜索新题' }, { coverImage: '/new.webp' }])(
    'updates the Chinese date on a mixed rollback with %j',
    async (change) => {
      const { service, news } = fixture();
      await service.update(95, await parse(translation));
      await service.update(95, await parse({ ...rollback, ...change }));
      expect(news.update.mock.calls[1][0].data.contentUpdatedAt).toBeInstanceOf(Date);
    },
  );

  it('does not treat an undated record as an imported translation', async () => {
    const { service, news } = fixture();
    await service.update(95, await parse(rollback));
    expect(news.update.mock.calls[0][0].data.contentUpdatedAt).toBeInstanceOf(Date);
  });

  it('preserves the ordinary date rule when only the English title changes', async () => {
    const { service, news } = fixture();
    await service.update(95, await parse(translation));
    await service.update(
      95,
      await parse({ titleEn: 'Edited title', englishContentUpdatedAt: null }),
    );
    expect(news.update.mock.calls[1][0].data.contentUpdatedAt).toBeInstanceOf(Date);
  });

  it('carries original dates and cover through a validated edit and public detail read', async () => {
    const { service, news } = fixture();
    await service.update(
      95,
      await parse({ ...translation, titleEn: 'Reviewed', contentEn: 'Copy' }),
    );
    expect(news.update.mock.calls[0][0].data).not.toHaveProperty('contentUpdatedAt');
    expect(await service.getPublicDetail('legacy')).toMatchObject({
      ...translation,
      publishDate: new Date('2026-09-01T00:00:00Z'),
      contentUpdatedAt: new Date('2026-09-10T00:00:00Z'),
    });
    await service.update(95, await parse({ titleZh: '中文修订' }));
    expect(news.update.mock.calls[1][0].data).toHaveProperty('contentUpdatedAt');
    expect(await service.getPublicDetail('legacy')).toMatchObject(translation);
  });
  it('preserves the day-only value and reviewed source label on creation', async () => {
    const { service } = fixture();
    const input = {
      titleZh: '原稿',
      titleEn: 'Reviewed',
      contentEn: 'Copy',
      englishContentUpdatedAt: '2026-09-08',
      englishSourceDate: { label: 'Source reviewed', date: '2026-08-06' },
    };
    expect(await service.create(await parse(input, CreateNewsDto))).toMatchObject(input);
  });
  it('does not fabricate missing fields and permits explicit rollback', async () => {
    const { service, news } = fixture();
    await service.update(95, await parse({ sortOrder: 5 }));
    expect(news.update.mock.calls[0][0].data).toEqual({ sortOrder: 5 });
    await service.update(
      95,
      await parse({ englishSourceDate: null, englishContentUpdatedAt: null }),
    );
    expect(news.update.mock.calls[1][0].data).toEqual({
      englishSourceDate: Prisma.DbNull,
      englishContentUpdatedAt: null,
    });
  });
  it.each([
    { englishContentUpdatedAt: '2026-02-30' },
    { englishContentUpdatedAt: '2026-02-08T04:00:00' },
    { englishContentUpdatedAt: 'invalid' },
    { englishSourceDate: { label: 'review', date: '2026-03-01' } },
    { englishSourceDate: { label: 'Source updated', date: '2026-03-01T00:00:00Z' } },
    { englishSourceDate: { label: 'Source updated', date: '2026-02-29' } },
    { englishSourceDate: { date: '2026-09-01' } },
    { englishSourceDate: [] },
    { englishCoverImage: 'https://example.org/image.webp' },
    { englishCoverImage: '/images/news/../cover.png' },
  ])('rejects invalid input %j', async (input) => {
    await expect(parse(input)).rejects.toThrow();
  });
  it('rejects future translation dates before a database write', async () => {
    const { service, news } = fixture();
    await expect(
      service.update(95, await parse({ englishContentUpdatedAt: '2999-01-01' })),
    ).rejects.toThrow('future');
    expect(news.update).not.toHaveBeenCalled();
  });
});
