import type { NextFunction, Request, Response } from 'express';

// Register before CORS and body parsing so unsupported methods never enter ingestion.
export function requireLeadEventPost(allowedOrigins: readonly (string | undefined)[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (request.method === 'POST' || !/^\/api\/v1\/lead-events\/?$/i.test(request.path)) {
      next();
      return;
    }
    // A browser may ask for permission before its POST. Only the existing
    // origin policy may answer it. A plain OPTIONS is not a submission.
    if (
      request.method === 'OPTIONS' &&
      request.headers.origin &&
      allowedOrigins.includes(request.headers.origin) &&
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
