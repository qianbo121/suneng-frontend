import createNextIntlPlugin from 'next-intl/plugin';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next');

// Plain resource-list URLs use the existing internal route while keeping the
// public URL. That route renders from one cached complete collection, without
// independent page HTML caches. Search and filter URLs use the on-demand route.
// Middleware blocks direct access to the internal path.
const newsListFilterParams = ['q', 'topic', 'furnace', 'sort', 'format'].map((key) => ({ type: 'query', key }));
export const newsListPrerenderRewrites = [
  {
    source: '/:locale(zh|en)/news',
    has: [{ type: 'query', key: 'format', value: 'infographic' }],
    destination: '/:locale/news-prerendered/infographics',
  },
  {
    source: '/:locale(zh|en)/news',
    has: [{ type: 'query', key: 'format', value: 'project-report' }],
    destination: '/:locale/news-prerendered/project-reports',
  },
  {
    source: '/:locale(zh|en)/news',
    has: [{ type: 'query', key: 'page', value: '(?<page>[1-9]\\d?|1\\d\\d|200)' }],
    missing: newsListFilterParams,
    destination: '/:locale/news-prerendered/:page',
  },
  {
    source: '/:locale(zh|en)/news',
    missing: [{ type: 'query', key: 'page' }, ...newsListFilterParams],
    destination: '/:locale/news-prerendered/1',
  },
];

// Outside development, let Next resolve this preview as an unmatched URL before
// the locale layout can stream a 200 response. Keep the existing full 404 page.
export const unavailablePreviewRewrites = process.env.NODE_ENV === 'development' ? [] : [
  {
    source: '/:locale(zh|en)/products/animation-review',
    destination: '/:locale/__unavailable-animation-review',
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Keep page metadata in the initial head for browsers and crawlers.
  htmlLimitedBots: /.*/,
  // Resolve unmatched URLs outside cached page rendering and streamed layouts.
  experimental: { globalNotFound: true },
  distDir,
  // Keep each environment's generated route checks out of the other's program.
  // Source-only tsc uses tsconfig.json; Next still checks freshly generated types.
  typescript: {
    tsconfigPath: process.env.NODE_ENV === 'development'
      ? 'tsconfig.next-dev.json'
      : 'tsconfig.next-build.json',
  },
  // Keep frequently visited routes ready during local UI work instead of
  // rebuilding them after every short pause. These options only affect dev.
  onDemandEntries: {
    maxInactiveAge: 10 * 60 * 1000,
    pagesBufferLength: 12,
  },
  // isomorphic-dompurify pulls in jsdom for server-side sanitization; keep it
  // external so webpack does not bundle jsdom (which then fails to resolve its
  // own CSS resources during the server build).
  serverExternalPackages: ['isomorphic-dompurify'],
  output: 'standalone',
  outputFileTracingRoot: path.join(__dirname, '..'),
  outputFileTracingIncludes: {
    '/*': ['./content/cases/**/*', './content/cases-en/**/*', './content/fork-review/*.json'],
  },
  images: {
    dangerouslyAllowSVG: true,
    contentDispositionType: 'inline',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    formats: ['image/avif', 'image/webp'],
    minimumCacheTTL: 2592000,
    deviceSizes: [360, 414, 640, 768, 1024, 1280, 1440, 1920, 2560, 2880, 3840],
    imageSizes: [48, 64, 96, 128, 160, 220, 320, 480, 640],
    qualities: [75, 85, 100],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'omo-oss-image.thefastimg.com',
      },
      {
        protocol: 'https',
        hostname: 'www.jssngyl.cn',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        pathname: '/uploads/**',
      },
      {
        protocol: 'http',
        hostname: '127.0.0.1',
        pathname: '/uploads/**',
      },
    ],
  },
  async headers() {
    return [
      // These paths are not content-hashed. Revalidate daily so replacement
      // media updates promptly; do not label them immutable.
      ...['/videos/:path*', '/partner-map/:path*', '/maps/:path*', '/downloads/:path*', '/favicon-32x32.png', '/favicon-48x48.png', '/apple-touch-icon.png'].map((source) => ({
        source,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, must-revalidate' }],
      })),
      {
        source: '/downloads/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      ...(process.env.SITE_NOINDEX === 'true'
        ? [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }]
        : []),
    ];
  },
  async rewrites() {
    return { beforeFiles: [...unavailablePreviewRewrites, {
      source: '/:locale(zh|en)/news/:slug',
      has: [{ type: 'header', key: 'x-suneng-news-revision', value: '(?<newsRevision>[a-f0-9]{64})' }],
      destination: '/:locale/news-prerendered/detail/:slug/:newsRevision',
    }, ...newsListPrerenderRewrites] };
  },
  async redirects() {
    return [
      { source: '/case/henan-annealing-solution-line', destination: '/zh/case/stainless-strip-annealing-supply-scope', permanent: true },
      { source: '/:locale(zh|en)/case/henan-annealing-solution-line', destination: '/:locale/case/stainless-strip-annealing-supply-scope', permanent: true },
      { source: '/images/about/cases/10-case-henan-annealing-solution-line.jpg', destination: '/images/about/cases/stainless-strip-annealing-line.jpg', permanent: true },
      { source: '/images/case-covers/henan-strip-annealing-850.webp', destination: '/images/case-covers/stainless-strip-annealing-850.webp', permanent: true },
      { source: '/uploads/2026/11/1794381450589-c85dc4aa-bfb0-4711-913f-8acce61b6a44.webp', destination: '/images/news/resources-zh/140-body.webp', permanent: true },
      { source: '/images/news/resources-en/140-body.webp', destination: '/images/news/resources-en/140-strip-supply.webp', permanent: true },
      { source: '/zh/about/profile', destination: '/zh/about', permanent: true },
      { source: '/zh/about/suneng-profile', destination: '/zh/about', permanent: true },
      { source: '/zh/about/chairman', destination: '/zh/about', permanent: true },
      { source: '/zh/about/timeline', destination: '/zh/about', permanent: true },
      { source: '/zh/about/culture', destination: '/zh/about', permanent: true },
      { source: '/en/about/profile', destination: '/en/about', permanent: true },
      { source: '/en/about/suneng-profile', destination: '/en/about', permanent: true },
      { source: '/en/about/chairman', destination: '/en/about', permanent: true },
      { source: '/en/about/timeline', destination: '/en/about', permanent: true },
      { source: '/en/about/culture', destination: '/en/about', permanent: true },
      { source: '/zh/products/detail', destination: '/zh/products', permanent: true },
      { source: '/en/products/detail', destination: '/en/products', permanent: true },
    ];
  },
};

export default withNextIntl(nextConfig);
