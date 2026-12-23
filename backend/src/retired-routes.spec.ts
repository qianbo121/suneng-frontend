import { Test } from '@nestjs/testing';
import { AppModule } from './app.module';
import { PrismaService } from './prisma/prisma.service';
import { InquiryNotificationProcessor } from './modules/custom-requirement/inquiry-notification.processor';

// Jest cannot parse the sanitizer's transitive ESM bundle. This test only
// registers routes. Abort if registration ever attempts to process a body.
jest.mock('isomorphic-dompurify', () => ({
  __esModule: true,
  default: {
    sanitize: () => {
      throw new Error('Body work during route registration');
    },
  },
}));

type Route = { path: string; methods: Record<string, boolean> };
type Router = { stack: { route?: Route }[] };

describe('Retired management routes in the assembled application', () => {
  let endpoints: string[];

  beforeAll(async () => {
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(InquiryNotificationProcessor)
      .useValue({})
      .compile();
    const app = module.createNestApplication({ logger: false });
    app.setGlobalPrefix('api');
    try {
      await app.init();
      const server = app.getHttpAdapter().getInstance() as { router: Router };
      endpoints = server.router.stack.flatMap(({ route }) =>
        route
          ? Object.keys(route.methods)
              .filter((m) => route.methods[m])
              .map((m) => m.toUpperCase() + ' ' + route.path)
          : [],
      );
    } finally {
      await app.close();
    }
  });

  it.each([
    'v1/products',
    'admin/products',
    'v1/product-categories',
    'admin/product-categories',
    'admin/dashboard',
    'v1/banners',
    'admin/banners',
    'v1/partners',
    'admin/partners',
  ])('does not expose %s in any method', (path) => {
    const root = '/api/' + path;
    expect(
      endpoints.map((e) => e.split(' ')[1]).filter((p) => p === root || p.startsWith(root + '/')),
    ).toEqual([]);
  });

  it.each([
    'POST /api/v1/lead-events',
    'GET /api/admin/analytics/lead-events',
    'POST /api/v1/custom-requirements',
    'POST /api/v2/custom-requirements',
    'GET /api/admin/custom-requirements/:id',
    'GET /api/admin/news',
    'GET /api/svc/inquiries/read',
    'GET /api/svc/news/read',
    'GET /api/svc/growth/overview',
    'POST /api/svc/growth/overview',
  ])('keeps %s registered exactly once', (key) => {
    expect(endpoints.filter((e) => e === key)).toHaveLength(1);
  });
});
