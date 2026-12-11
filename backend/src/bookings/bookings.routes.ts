import { RequestHandler, Router } from 'express';
import { BookingsController } from './bookings.controller';

/** Booking routes that live under /api/events/:id (booking an event). Login required. */
export function createEventBookingRouter(controller: BookingsController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.post('/:id/book', requireAuth, controller.book);
  return router;
}

/** URL map for /api/bookings/*. Login required; users only ever reach their own bookings. */
export function createBookingsRouter(controller: BookingsController, requireAuth: RequestHandler): Router {
  const router = Router();
  router.get('/me', requireAuth, controller.listMine);
  router.post('/:id/cancel', requireAuth, controller.cancel);
  return router;
}
