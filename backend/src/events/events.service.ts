import { ConflictError } from '../errors/app.errors';
import { EVENT_CODE_TAKEN, EventRepository } from './event.repository';
import { CreateEventInput, EventRecord } from './event.types';

/** Business rules for events. Knows nothing about HTTP or Prisma. */
export class EventsService {
  constructor(private readonly events: EventRepository) {}

  /** Creates an event. Rule from the brief: no two events may share an event code. */
  async create(input: CreateEventInput): Promise<EventRecord> {
    if (await this.events.findByCode(input.code)) {
      throw new ConflictError(EVENT_CODE_TAKEN);
    }
    return this.events.create(input);
  }
}
