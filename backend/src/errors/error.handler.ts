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

  const bodyError = asClientBodyError(err);
  if (bodyError) {
    const message = bodyError.type === 'entity.too.large' ? 'Request body is too large' : bodyError.message;
    res.status(bodyError.status).json({ error: message });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side' });
}

/** express.json() marks a body it cannot parse with type 'entity.parse.failed'. */
function isInvalidJsonBody(err: unknown): boolean {
  return (err as { type?: unknown } | null)?.type === 'entity.parse.failed';
}

/**
 * express.json() rejects bodies that are too large or in an unsupported charset or encoding
 * with a 4xx error it marks as safe to show (expose: true). Those are the client's fault, not ours.
 */
function asClientBodyError(err: unknown): { status: number; type?: string; message: string } | null {
  const candidate = err as { status?: unknown; expose?: unknown; type?: unknown; message?: unknown } | null;
  const status = candidate?.status;
  if (typeof status === 'number' && status >= 400 && status < 500 && candidate?.expose === true) {
    return {
      status,
      type: typeof candidate.type === 'string' ? candidate.type : undefined,
      message: typeof candidate.message === 'string' ? candidate.message : 'Request body could not be read',
    };
  }
  return null;
}
