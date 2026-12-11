import { NextFunction, Request, Response } from 'express';
import { AppError } from './app.errors';

/**
 * Last stop for every error thrown in a route.
 * Known AppErrors become { error: message } with their status; anything else is a 500.
 */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  if (isInvalidJsonBody(err)) {
    res.status(400).json({ error: 'Request body is not valid JSON' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side' });
}

/** express.json() marks a body it cannot parse with type 'entity.parse.failed'. */
function isInvalidJsonBody(err: unknown): boolean {
  return (err as { type?: unknown } | null)?.type === 'entity.parse.failed';
}
