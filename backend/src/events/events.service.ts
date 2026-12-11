import { EventRepository } from './event.repository';
import { CreateEventInput, EventRecord } from './event.types';

/**
 * Business rules for events. Knows nothing about HTTP or Prisma.
 * (Validation and the unique-code rule are added in slice B4.)
 */
export class EventsService {
  constructor(private readonly events: EventRepository) {}

  create(input: CreateEventInput): Promise<EventRecord> {
    return this.events.create(input);
  }
}
