import { Prisma, PrismaClient } from '@prisma/client';
import { isUniqueConstraintError } from '../db/prisma.errors';
import { ConflictError, ValidationError } from '../errors/app.errors';
import { BOOKING_CONFIRMED } from '../shared/domain';
import { MAX_SEATS } from '../shared/limits';
import { CreateEventInput, EventRecord, EventSearchFilters, UpdateEventInput } from './event.types';

/** Storage operations for events. The service depends on this interface, not on Prisma. */
export interface EventRepository {
  /** Saves a new event. Throws ConflictError if the event code is already taken. */
  create(data: CreateEventInput): Promise<EventRecord>;
  /** Saves changes to an existing event. Throws ConflictError if the new code is already taken. */
  update(id: number, data: UpdateEventInput): Promise<EventRecord>;
  /**
   * Deletes an event and its cancelled bookings, as one unit.
   * Throws ConflictError if anyone still holds a confirmed booking for it.
   */
  delete(id: number): Promise<void>;
  /** Adds seats in one database step, so it cannot clash with bookings happening at the same time. */
  addSeats(id: number, seats: number): Promise<EventRecord>;
  findById(id: number): Promise<EventRecord | null>;
  findByCode(code: string): Promise<EventRecord | null>;
  /** Events whose date is after `since`, soonest first. */
  findUpcoming(since: Date): Promise<EventRecord[]>;
  /** Upcoming events matching every given filter, soonest first. */
  search(filters: EventSearchFilters, since: Date): Promise<EventRecord[]>;
}

/** Only the public event fields (internal columns like createdAt stay inside the database). */
const EVENT_FIELDS = {
  id: true,
  code: true,
  name: true,
  venue: true,
  category: true,
  date: true,
  ticketPrice: true,
  seatsAvailable: true,
  posterUrl: true,
  description: true,
} as const;

export const EVENT_CODE_TAKEN = 'Event code already exists';
export const EVENT_HAS_BOOKINGS = 'Event has confirmed bookings';

/** EventRepository backed by the Prisma database client. */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  create(data: CreateEventInput): Promise<EventRecord> {
    return rejectDuplicateCode(this.db.event.create({ data, select: EVENT_FIELDS }));
  }

  update(id: number, data: UpdateEventInput): Promise<EventRecord> {
    return rejectDuplicateCode(this.db.event.update({ where: { id }, data, select: EVENT_FIELDS }));
  }

  async delete(id: number): Promise<void> {
    await this.db.$transaction(async (tx) => {
      // Checked inside the same transaction as the delete, so a booking made in
      // between cannot slip through and be deleted with the event.
      const confirmed = await tx.booking.count({ where: { eventId: id, status: BOOKING_CONFIRMED } });
      if (confirmed > 0) {
        throw new ConflictError(EVENT_HAS_BOOKINGS);
      }
      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
    });
  }

  async addSeats(id: number, seats: number): Promise<EventRecord> {
    // Add only if the new total stays within MAX_SEATS, checked in the same statement.
    const { count } = await this.db.event.updateMany({
      where: { id, seatsAvailable: { lte: MAX_SEATS - seats } },
      data: { seatsAvailable: { increment: seats } },
    });
    if (count === 0) {
      throw new ValidationError(`Seats available must be at most ${MAX_SEATS}`);
    }
    return this.db.event.findUniqueOrThrow({ where: { id }, select: EVENT_FIELDS });
  }

  findById(id: number): Promise<EventRecord | null> {
    return this.db.event.findUnique({ where: { id }, select: EVENT_FIELDS });
  }

  findByCode(code: string): Promise<EventRecord | null> {
    return this.db.event.findUnique({ where: { code }, select: EVENT_FIELDS });
  }

  findUpcoming(since: Date): Promise<EventRecord[]> {
    return this.db.event.findMany({
      where: { date: { gt: since } },
      orderBy: { date: 'asc' },
      select: EVENT_FIELDS,
    });
  }

  search(filters: EventSearchFilters, since: Date): Promise<EventRecord[]> {
    return this.db.event.findMany({
      where: toSearchWhere(filters, since),
      orderBy: { date: 'asc' },
      select: EVENT_FIELDS,
    });
  }
}

/**
 * Two saves with the same code at the same moment can both pass the service's
 * check; the database's unique rule catches the second one and we report it as 409.
 */
async function rejectDuplicateCode<T>(save: Promise<T>): Promise<T> {
  try {
    return await save;
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ConflictError(EVENT_CODE_TAKEN);
    }
    throw error;
  }
}

/**
 * Turns search filters into a database query. Only events after `since` (live or upcoming) are ever found.
 * On SQLite, `contains` uses LIKE, which ignores case for plain letters.
 */
function toSearchWhere(filters: EventSearchFilters, since: Date): Prisma.EventWhereInput {
  return {
    AND: [
      { date: { gt: since } },
      filters.name ? { name: { contains: filters.name } } : {},
      filters.venue ? { venue: { contains: filters.venue } } : {},
      filters.category ? { category: filters.category } : {},
      filters.dateFrom ? { date: { gte: filters.dateFrom } } : {},
      filters.dateTo ? { date: { lte: filters.dateTo } } : {},
      filters.minPrice !== undefined ? { ticketPrice: { gte: filters.minPrice } } : {},
      filters.maxPrice !== undefined ? { ticketPrice: { lte: filters.maxPrice } } : {},
    ],
  };
}
