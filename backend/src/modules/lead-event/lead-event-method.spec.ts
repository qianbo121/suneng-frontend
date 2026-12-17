import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { LeadEventController } from './lead-event.controller';
import { LeadEventService } from './lead-event.service';
import { requireLeadEventPost } from './lead-event-method';

describe('public lead event method handling', () => {
  let app: INestApplication;
  let base: string;
  const createPublic = jest.fn().mockResolvedValue({ received: true });

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      controllers: [LeadEventController],
      providers: [{ provide: LeadEventService, useValue: { createPublic } }],
    }).compile();
    app = module.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(requireLeadEventPost(['https://allowed.example']));
    app.enableCors({ origin: ['https://allowed.example'], credentials: true });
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
});
