import type { CorsOptionsDelegate } from '@nestjs/common/interfaces/external/cors-options.interface';
import type { NextFunction, Request, Response } from 'express';

const leadPath = /^\/api\/v1\/lead-events\/?$/i;

function isApexLeadPost(request: Request, allowedOrigins: readonly (string | undefined)[]) {
  return (
    request.headers.origin === 'https://jssngyl.cn' &&
    allowedOrigins.includes('https://www.jssngyl.cn') &&
    leadPath.test(request.path) &&
    (request.method === 'POST' ||
      (request.method === 'OPTIONS' && request.headers['access-control-request-method'] === 'POST'))
  );
}

// Only the public collector needs this extra origin. Do not grant it credentialed access.
export function websiteCors(
  allowedOrigins: readonly (string | undefined)[],
): CorsOptionsDelegate<Request> {
  return (request, callback) => {
    if (isApexLeadPost(request, allowedOrigins)) {
      callback(null, {
        origin: true,
        methods: ['POST'],
        allowedHeaders: ['Content-Type'],
        credentials: false,
      });
      return;
    }
    const origin = request.headers.origin;
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, { origin: true, credentials: true });
      return;
    }
    callback(new Error('Origin not allowed by CORS'), { origin: false });
  };
}

// Register before CORS and body parsing so unsupported methods never enter ingestion.
export function requireLeadEventPost(allowedOrigins: readonly (string | undefined)[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (request.method === 'POST' || !leadPath.test(request.path)) {
      next();
      return;
    }
    // A browser may ask for permission before its POST. Only the existing
    // origin policy may answer it. A plain OPTIONS is not a submission.
    if (
      request.method === 'OPTIONS' &&
      request.headers.origin &&
      (allowedOrigins.includes(request.headers.origin) ||
        isApexLeadPost(request, allowedOrigins)) &&
      request.headers['access-control-request-method'] === 'POST'
    ) {
      next();
      return;
    }

    response
      .status(405)
      .set('Allow', 'POST')
      .json({
        code: 405,
        data: { path: request.path, timestamp: new Date().toISOString() },
        message: 'Method Not Allowed',
      });
  };
}
