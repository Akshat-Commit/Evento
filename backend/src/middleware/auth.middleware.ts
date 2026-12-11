import { NextFunction, Request, RequestHandler, Response } from 'express';
import { TokenService } from '../auth/token.service';
import { ADMIN_ROLE } from '../auth/user.types';
import { ForbiddenError, UnauthorizedError } from '../errors/app.errors';

/** The logged-in user, as read from their token. */
export interface AuthUser {
  id: number;
  role: string;
}

// Lets route handlers read req.user after requireAuth has run.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

const BEARER_PREFIX = 'Bearer ';

/**
 * Builds the guard that only lets requests through when they carry a valid
 * "Authorization: Bearer <token>" header. It sets req.user for later handlers.
 */
export function createRequireAuth(tokens: TokenService): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    if (!header?.startsWith(BEARER_PREFIX)) {
      throw new UnauthorizedError('Authentication required');
    }

    try {
      const payload = tokens.verify(header.slice(BEARER_PREFIX.length));
      req.user = { id: payload.sub, role: payload.role };
    } catch {
      throw new UnauthorizedError('Authentication required');
    }

    next();
  };
}

/** Guard for admin-only routes. Must run after requireAuth, which sets req.user. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.user?.role !== ADMIN_ROLE) {
    throw new ForbiddenError('Admin access required');
  }
  next();
};
