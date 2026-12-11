import { Request, Response } from 'express';
import { EVENT_NOT_FOUND } from '../events/events.service';
import { requireIdParam } from '../shared/validation';
import { BookingsService } from './bookings.service';
import { validateTicketCount } from './bookings.validation';

/** Translates HTTP requests into BookingsService calls and results into HTTP responses. */
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  book = async (req: Request, res: Response): Promise<void> => {
    const eventId = requireIdParam(req.params.id, EVENT_NOT_FOUND);
    const tickets = validateTicketCount(req.body);
    // requireAuth runs first on this route, so req.user is always set here.
    const booking = await this.bookingsService.book(req.user!.id, eventId, tickets);
    res.status(201).json({ booking });
  };

  listMine = async (req: Request, res: Response): Promise<void> => {
    const bookings = await this.bookingsService.listMine(req.user!.id);
    res.status(200).json({ bookings });
  };
}
