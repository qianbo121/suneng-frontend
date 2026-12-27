import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { LeadEventController } from './lead-event.controller';
import { LeadEventService } from './lead-event.service';
import { requireLeadEventPost, websiteCors } from './lead-event-method';

describe('public lead event method handling', () => {
  let app: INestApplication;
  let base: string;
  const apex = 'https://jssngyl.cn';
  const primary = 'https://www.jssngyl.cn';
  const allowed = ['https://allowed.example', primary];
  const createPublic = jest.fn().mockResolvedValue({ received: true });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [LeadEventController],
      providers: [{ provide: LeadEventService, useValue: { createPublic } }],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(requireLeadEventPost(allowed));
    app.enableCors(websiteCors(allowed));
    app.useGlobalPipes(new ValidationPipe());
    await app.listen(0, '127.0.0.1');
    base = await app.getUrl();
  });

  afterAll(async () => {
    await app?.close();
  });

  beforeEach(() => {
    createPublic.mockClear();
  });

  it.each(['GET', 'HEAD', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'])(
    'rejects %s on this path only, without writing',
    async (method) => {
      for (const suffix of ['', '/?origin=private']) {
        const result = await fetch(base + '/api/v1/lead-events' + suffix, { method });
        expect(result.status).toBe(405);
        expect(result.headers.get('allow')).toBe('POST');
        const body = await result.text();
        if (method === 'HEAD') expect(body).toBe('');
        else expect(JSON.parse(body).code).toBe(405);
        expect(body).not.toContain('private');
      }
      expect(createPublic).not.toHaveBeenCalled();
    },
  );

  it('preserves normal POST validation and writes once', async () => {
    const submit = (eventType: string) =>
      fetch(base + '/api/v1/lead-events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType }),
      });
    expect((await submit('invalid')).status).toBe(400);
    const result = await submit('page_view');
    expect(result.status).toBe(201);
    expect(await result.json()).toEqual({ received: true });
    expect(createPublic).toHaveBeenCalledTimes(1);
  });

  it('lets the origin policy handle a POST preflight without ingesting an event', async () => {
    for (const origin of ['https://allowed.example', 'https://unknown.example']) {
      const response = await fetch(base + '/api/v1/lead-events', {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      });
      expect(response.status).toBe(origin === 'https://allowed.example' ? 204 : 405);
      expect(response.headers.get('access-control-allow-origin')).toBe(
        origin === 'https://allowed.example' ? origin : null,
      );
    }
    const other = await fetch(base + '/api/v1/lead-events', {
      method: 'OPTIONS',
      headers: { Origin: 'https://allowed.example', 'Access-Control-Request-Method': 'GET' },
    });
    expect(other.status).toBe(405);
    expect(createPublic).not.toHaveBeenCalled();
    const posted = await fetch(base + '/api/v1/lead-events', {
      method: 'POST',
      headers: { Origin: 'https://allowed.example', 'Content-Type': 'application/json' },
      body: JSON.stringify({ eventType: 'page_view' }),
    });
    expect(posted.status).toBe(201);
    expect(posted.headers.get('access-control-allow-origin')).toBe('https://allowed.example');
    expect(createPublic).toHaveBeenCalledTimes(1);
  });

  it('leaves other routes and their preflight handling alone', async () => {
    expect((await fetch(base + '/api/v1/lead-events/other')).status).toBe(404);
    const preflight = await fetch(base + '/api/admin/analytics/lead-events', { method: 'OPTIONS' });
    expect(preflight.status).toBe(204);
    expect(createPublic).not.toHaveBeenCalled();
  });

  it.each([apex, primary])(
    'accepts a JSON event from %s only once after preflight',
    async (origin) => {
      const url = base + '/api/v1/lead-events';
      const check = await fetch(url, {
        method: 'OPTIONS',
        headers: {
          Origin: origin,
          'Access-Control-Request-Method': 'POST',
          'Access-Control-Request-Headers': 'content-type',
        },
      });
      expect(check.status).toBe(204);
      expect(check.headers.get('access-control-allow-origin')).toBe(origin);
      expect(check.headers.get('access-control-allow-headers')?.toLowerCase()).toBe('content-type');
      if (origin === apex) expect(check.headers.get('access-control-allow-methods')).toBe('POST');
      expect(createPublic).not.toHaveBeenCalled();
      const submitted = await fetch(url, {
        method: 'POST',
        headers: { Origin: origin, 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: 'page_view', properties: { collectionId: 'same-1' } }),
      });
      expect(submitted.status).toBe(201);
      expect(submitted.headers.get('access-control-allow-origin')).toBe(origin);
      expect(submitted.headers.get('access-control-allow-credentials')).toBe(
        origin === apex ? null : 'true',
      );
      expect(createPublic).toHaveBeenCalledTimes(1);
      expect(createPublic.mock.calls[0][0]).toMatchObject({
        properties: { collectionId: 'same-1' },
      });
    },
  );

  it.each([
    ['http://jssngyl.cn', 'POST'],
    ['https://jssngyl.cn.example', 'POST'],
    ['https://jssngyl.cn:8080', 'POST'],
    [apex, 'DELETE'],
    [apex, 'GET'],
  ])('denies a preflight from %s for %s', async (origin, method) => {
    const response = await fetch(base + '/api/v1/lead-events', {
      method: 'OPTIONS',
      headers: { Origin: origin, 'Access-Control-Request-Method': method },
    });
    expect(response.status).toBe(405);
    expect(response.headers.has('access-control-allow-origin')).toBe(false);
    expect(createPublic).not.toHaveBeenCalled();
  });

  it('does not enable the apex origin on other paths or non-production configurations', () => {
    for (const [path, origins] of [
      ['/api/admin/analytics/lead-events', allowed],
      ['/api/v1/custom-requirements', allowed],
      ['/api/v1/lead-events/other', allowed],
      ['/api/v1/lead-events', ['https://allowed.example']],
    ] as const) {
      for (const method of ['POST', 'OPTIONS']) {
        const callback = jest.fn();
        websiteCors(origins)(
          {
            path,
            method,
            headers: { origin: apex, 'access-control-request-method': 'POST' },
          } as import('express').Request,
          callback,
        );
        expect(callback).toHaveBeenCalledWith(expect.any(Error), { origin: false });
      }
    }
  });
});
