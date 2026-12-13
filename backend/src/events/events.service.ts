import { ConflictError, NotFoundError } from '../errors/app.errors';
import { Clock } from '../shared/clock';
import { EVENT_NOT_FOUND, LIVE_FOR_MS } from '../shared/domain';
import { EVENT_CODE_TAKEN, EventRepository } from './event.repository';
import { CreateEventInput, EventRecord, EventSearchFilters, UpdateEventInput } from './event.types';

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

  /**
   * Changes some fields of an existing event.
   * Rule from the brief: the new code must not belong to a different event.
   */
  async update(id: number, input: UpdateEventInput): Promise<EventRecord> {
    await this.findOrFail(id);
    if (input.code !== undefined) {
      const owner = await this.events.findByCode(input.code);
      if (owner && owner.id !== id) {
        throw new ConflictError(EVENT_CODE_TAKEN);
      }
    }
    return this.events.update(id, input);
  }

  /** Deletes an event. Refused (409) while anyone holds a confirmed booking for it (decision D6). */
  async remove(id: number): Promise<void> {
    await this.findOrFail(id);
    await this.events.delete(id);
  }

  /** Adds seats to an event, e.g. so a sold-out event can be booked again. */
  async addSeats(id: number, seats: number): Promise<EventRecord> {
    await this.findOrFail(id);
    return this.events.addSeats(id, seats);
  }

  /** Live and upcoming events, soonest first (sold-out events included); events that are over are left out. */
  listUpcoming(): Promise<EventRecord[]> {
    return this.events.findUpcoming(this.liveSince());
  }

  /** Live and upcoming events matching every given filter, soonest first. */
  search(filters: EventSearchFilters): Promise<EventRecord[]> {
    return this.events.search(filters, this.liveSince());
  }

  /** The earliest start time of a show that is still live; anything earlier is over. */
  private liveSince(): Date {
    return new Date(this.clock.now().getTime() - LIVE_FOR_MS);
  }

  private async findOrFail(id: number): Promise<EventRecord> {
    const event = await this.events.findById(id);
    if (!event) {
      throw new NotFoundError(EVENT_NOT_FOUND);
    }
    return event;
  }
}
