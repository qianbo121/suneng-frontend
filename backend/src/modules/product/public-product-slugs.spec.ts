import { BadRequestException, NotFoundException } from '@nestjs/common';
import { PublishStatus } from '@prisma/client';
import { ProductService } from './product.service';
import { PUBLIC_PRODUCT_SLUGS } from './public-product-slugs';

function fixture(slug = 'not-a-site-product') {
  const product = {
    findUnique: jest.fn().mockResolvedValue({ id: 5, slug, status: PublishStatus.published }),
    findFirst: jest.fn().mockResolvedValue(null),
    findMany: jest.fn().mockResolvedValue([]),
    count: jest.fn().mockResolvedValue(0),
    create: jest.fn(({ data }) => data),
    update: jest.fn(({ data, where }) => ({ ...data, ...where })),
  };
  const service = new ProductService({
    product,
    $transaction: (queries: unknown[]) => Promise.all(queries),
  } as never);
  return { service, product };
}

describe('Dedicated product publication', () => {
  it('matches the public routes shipped by the frontend', () => {
    const routes = jest.requireActual('../../../../frontend/src/lib/products/detail-slugs');
    expect(PUBLIC_PRODUCT_SLUGS).toEqual(routes.PRODUCT_DETAIL_SLUGS);
  });

  it('keeps a hot draft private, even on an explicit publication attempt', async () => {
    const { service, product } = fixture();
    await service.create({
      nameZh: '留在后台',
      slug: 'not-a-site-product',
      categoryId: 1,
      isHot: true,
    });
    expect(product.create.mock.calls[0][0].data).toMatchObject({ status: 'draft', isHot: true });
    await expect(service.updateStatus(5, PublishStatus.published)).rejects.toThrow(
      BadRequestException,
    );
    expect(product.update).not.toHaveBeenCalled();
    await service.updateStatus(5, PublishStatus.offline);
    expect(product.update).toHaveBeenCalledTimes(1);
  });

  it('filters list, count and hot products before paginating, with no admin filter', async () => {
    const { service, product } = fixture();
    await service.getPublicList({ categoryId: 3, page: 1, pageSize: 10 });
    await service.getHotList();
    await service.getAdminList({ page: 1, pageSize: 10 });
    const filter = { status: 'published', slug: { in: [...PUBLIC_PRODUCT_SLUGS] } };
    const list = product.findMany.mock.calls[0][0].where;
    expect(list).toEqual({ ...filter, categoryId: 3 });
    expect(product.count.mock.calls[0][0].where).toEqual(list);
    expect(product.findMany.mock.calls[1][0].where).toEqual({ ...filter, isHot: true });
    expect(product.findMany.mock.calls[2][0].where).not.toHaveProperty('slug');
  });

  it.each(['unknown', 'constructor', 'trolley-furnace-1', 'TROLLEY-FURNACE'])(
    'rejects hidden / unlisted details such as %s before lookup',
    async (slug) => {
      const { service, product } = fixture(slug);
      await expect(service.getPublicDetail(slug)).rejects.toThrow(NotFoundException);
      expect(product.findFirst).not.toHaveBeenCalled();
    },
  );

  it.each([...PUBLIC_PRODUCT_SLUGS])('keeps the dedicated page %s', async (slug) => {
    const { service, product } = fixture(slug);
    product.findFirst.mockResolvedValue({ slug });
    await expect(service.getPublicDetail(slug)).resolves.toEqual({ slug });
    expect(product.findFirst.mock.calls[0][0].where).toEqual({ slug, status: 'published' });
    await service.updateStatus(5, PublishStatus.published);
    expect(product.update.mock.calls[0][0].where).toEqual({ id: 5, slug });
  });

  it('drops publication on URL change, but not on an ordinary edit', async () => {
    const { service, product } = fixture('box-furnace');
    await service.update(5, { isHot: true, nameZh: '更新名称', nameEn: 'Updated title' });
    expect(product.update.mock.calls[0][0].data).not.toHaveProperty('slug');
    expect(product.update.mock.calls[0][0].data).not.toHaveProperty('status');
    await service.update(5, { slug: 'new-product', isHot: true });
    expect(product.update.mock.calls[1][0].data).toMatchObject({
      slug: 'new-product',
      status: 'draft',
    });
  });
});
