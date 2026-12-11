import { Request, Response } from 'express';
import { EventsService } from './events.service';

/** Translates HTTP requests into EventsService calls and results into HTTP responses. */
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const { code, name, venue, category, date, ticketPrice, seatsAvailable } = req.body;
    const event = await this.eventsService.create({
      code,
      name,
      venue,
      category,
      date: new Date(date),
      ticketPrice,
      seatsAvailable,
    });
    res.status(201).json({ event });
  };
}
