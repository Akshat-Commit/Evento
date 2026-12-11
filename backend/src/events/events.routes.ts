import { RequestHandler, Router } from 'express';

/** URL map for /api/events/*. Every events route requires a logged-in user. */
export function createEventsRouter(requireAuth: RequestHandler): Router {
  const router = Router();

  // Creating events is driven by the next B3 tests (admin guard, then the real create).
  router.post('/', requireAuth, (_req, res) => {
    res.status(501).json({ error: 'Creating events is not implemented yet' });
  });

  return router;
}
