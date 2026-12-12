import { Request, Response } from 'express';
import { requireIdParam } from '../shared/validation';
import { EVENT_NOT_FOUND } from '../shared/domain';
import { EventsService } from './events.service';
import { validateSearchQuery } from './events.search.validation';
import {
  validateCreateEventInput,
  validateSeatsToAdd,
  validateUpdateEventInput,
} from './events.validation';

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
    const id = requireIdParam(req.params.id, EVENT_NOT_FOUND);
    const input = validateUpdateEventInput(req.body);
    const event = await this.eventsService.update(id, input);
    res.status(200).json({ event });
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.eventsService.remove(requireIdParam(req.params.id, EVENT_NOT_FOUND));
    res.status(204).end();
  };

  addSeats = async (req: Request, res: Response): Promise<void> => {
    const id = requireIdParam(req.params.id, EVENT_NOT_FOUND);
    const seats = validateSeatsToAdd(req.body);
    const event = await this.eventsService.addSeats(id, seats);
    res.status(200).json({ event });
  };
}
