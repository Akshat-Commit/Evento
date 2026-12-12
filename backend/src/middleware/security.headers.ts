import { RequestHandler } from 'express';

/**
 * Basic protective headers for every response: browsers must not guess content
 * types, must not show the API inside a frame, and must not leak the referring URL.
 */
export const securityHeaders: RequestHandler = (_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
};
