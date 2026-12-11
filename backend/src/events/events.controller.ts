import { Request, Response } from 'express';
import { EventsService } from './events.service';
import { validateSearchQuery } from './events.search.validation';
import { validateCreateEventInput } from './events.validation';

/** Translates HTTP requests into EventsService calls and results into HTTP responses. */
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  create = async (req: Request, res: Response): Promise<void> => {
    const input = validateCreateEventInput(req.body);
    const event = await this.eventsService.create(input);
    res.status(201).json({ event });
  };

  listUpcoming = async (_req: Request, res: Response): Promise<void> => {
    const events = await this.eventsService.listUpcoming();
    res.status(200).json({ events });
  };

  search = async (req: Request, res: Response): Promise<void> => {
    const filters = validateSearchQuery(req.query);
    const events = await this.eventsService.search(filters);
    res.status(200).json({ events });
  };
}
