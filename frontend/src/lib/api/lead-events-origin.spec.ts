import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiPost } from './client';
import { trackPageView } from './lead-events';

const apex = 'https://jssngyl.cn';
const primary = 'https://www.jssngyl.cn';
const collector = '/api/v1/lead-events';

function at(origin: string, path = '/zh/news/example') {
  vi.stubGlobal('window', {
    location: new URL(path, origin),
    setTimeout,
    clearTimeout,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    matchMedia: () => ({ matches: false }),
  });
  vi.stubGlobal('document', { title: 'Example', referrer: '', visibilityState: 'visible' });
}

describe('public event destination', () => {
  const send = vi.fn<typeof fetch>();
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubEnv('NEXT_PUBLIC_API_URL', '/api');
    vi.stubGlobal(
      'fetch',
      send.mockReset().mockImplementation(async () => new Response(null, { status: 201 })),
    );
  });
  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([apex, primary])(
    'sends a page view directly from %s and preserves identity on retry',
    async (origin) => {
      at(origin, '/en/news/example');
      send.mockRejectedValueOnce(new TypeError('response lost'));
      trackPageView();
      await vi.advanceTimersByTimeAsync(15000);
      expect(send).toHaveBeenCalledTimes(2);
      for (const [url, options] of send.mock.calls) {
        expect(url).toBe(primary + collector);
        expect(options).toMatchObject({ method: 'POST', keepalive: true, cache: 'no-store' });
      }
      const first = JSON.parse(String(send.mock.calls[0][1]?.body));
      expect(first).toMatchObject({
        eventType: 'page_view',
        pagePath: '/en/news/example',
        properties: { collectionId: expect.any(String) },
      });
      expect(first.properties.collectionId).not.toBe('');
      expect(send.mock.calls[1][1]?.body).toBe(send.mock.calls[0][1]?.body);
    },
  );

  it('keeps distinct views on the same page separate', async () => {
    at(apex);
    trackPageView();
    await vi.advanceTimersByTimeAsync(100);
    trackPageView();
    await vi.advanceTimersByTimeAsync(15000);
    expect(send).toHaveBeenCalledTimes(2);
    expect(
      new Set(
        send.mock.calls.map(
          ([, options]) => JSON.parse(String(options?.body)).properties.collectionId,
        ),
      ).size,
    ).toBe(2);
  });

  it.each(['http://localhost:3000', 'https://jssngyl.cn.example', 'https://jssngyl.cn:8443'])(
    'keeps %s out of the production collector',
    async (origin) => {
      at(origin);
      await apiPost('/v1/lead-events');
      expect(send.mock.calls[0][0]).toBe(origin + collector);
    },
  );

  it('leaves other submissions and an explicitly configured third-party test base alone', async () => {
    at(apex);
    await apiPost('/v1/custom-requirements');
    await apiPost('/v1/lead-events/other');
    vi.stubEnv('NEXT_PUBLIC_API_URL', 'https://api.example/api');
    await apiPost('/v1/lead-events');
    expect(send.mock.calls.map(([url]) => url)).toEqual([
      apex + '/api/v1/custom-requirements',
      apex + collector + '/other',
      'https://api.example' + collector,
    ]);
  });
});
