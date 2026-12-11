import { Request, Response } from 'express';
import { BookingsService } from './bookings.service';
import { validateTicketCount } from './bookings.validation';
import { eventIdFrom } from '../events/events.controller';

/** Translates HTTP requests into BookingsService calls and results into HTTP responses. */
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const eventId = eventIdFrom(req);
    const tickets = validateTicketCount(req.body);
    // requireAuth runs first on this route, so req.user is always set here.
    const booking = await this.bookingsService.book(req.user!.id, eventId, tickets);
    res.status(201).json({ booking });
  };
}
