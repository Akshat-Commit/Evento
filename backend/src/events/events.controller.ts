import { Request, Response } from 'express';
import { NotFoundError } from '../errors/app.errors';
import { parseIdParam } from '../shared/validation';
import { EVENT_NOT_FOUND, EventsService } from './events.service';
import { validateSearchQuery } from './events.search.validation';
import { validateCreateEventInput, validateUpdateEventInput } from './events.validation';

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

  update = async (req: Request, res: Response): Promise<void> => {
    const id = eventIdFrom(req);
    const input = validateUpdateEventInput(req.body);
    const event = await this.eventsService.update(id, input);
    res.status(200).json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventsService.remove(eventIdFrom(req));
    res.status(204).end();
  };
}

/** The event id from the URL; a non-numeric id can never match an event, so it is a 404. */
export function eventIdFrom(req: Request): number {
  const id = parseIdParam(req.params.id);
  if (id === null) {
    throw new NotFoundError(EVENT_NOT_FOUND);
  }
  return id;
}
