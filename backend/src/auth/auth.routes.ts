import { Router } from 'express';
import { AuthController } from './auth.controller';

/** URL map for /api/auth/*. */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post('/register', controller.register);
  router.post('/login', controller.login);
  return router;
}
