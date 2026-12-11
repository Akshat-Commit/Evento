import { RequestHandler, Router } from 'express';
import { requireAdmin } from '../middleware/auth.middleware';
import { EventsController } from './events.controller';

/** URL map for /api/events/*. Every events route requires a logged-in user; changes require an admin. */
export function createEventsRouter(controller: EventsController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.get('/', requireAuth, controller.listUpcoming);
  // Must stay above any '/:id' route, or "search" would be read as an event id.
  router.get('/search', requireAuth, controller.search);
  router.post('/', requireAuth, requireAdmin, controller.create);
  router.put('/:id', requireAuth, requireAdmin, controller.update);
  router.delete('/:id', requireAuth, requireAdmin, controller.remove);
  router.post('/:id/add-seats', requireAuth, requireAdmin, controller.addSeats);
  return router;
}
