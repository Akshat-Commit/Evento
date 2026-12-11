import { ConflictError } from '../errors/app.errors';
import { Clock } from '../shared/clock';
import { EVENT_CODE_TAKEN, EventRepository } from './event.repository';
import { CreateEventInput, EventRecord, EventSearchFilters } from './event.types';

/** Business rules for events. Knows nothing about HTTP or Prisma. */
export class EventsService {
  constructor(
    private readonly events: EventRepository,
    private readonly clock: Clock,
  ) {}

  /** Creates an event. Rule from the brief: no two events may share an event code. */
  async create(input: CreateEventInput): Promise<EventRecord> {
    if (await this.events.findByCode(input.code)) {
      throw new ConflictError(EVENT_CODE_TAKEN);
    }
    return this.events.create(input);
  }

  /** Events that have not started yet, soonest first (sold-out events included). */
  listUpcoming(): Promise<EventRecord[]> {
    return this.events.findUpcoming(this.clock.now());
  }

  /** Upcoming events matching every given filter, soonest first. */
  search(filters: EventSearchFilters): Promise<EventRecord[]> {
    return this.events.search(filters, this.clock.now());
  }
}
