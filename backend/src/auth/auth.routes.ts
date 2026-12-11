import { Router } from 'express';
import { AuthController } from './auth.controller';

/** URL map for /api/auth/*. */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post('/register', controller.register);
  return router;
}
