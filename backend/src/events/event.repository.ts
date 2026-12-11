import { PrismaClient } from '@prisma/client';
import { CreateEventInput, EventRecord } from './event.types';

/** Storage operations for events. The service depends on this interface, not on Prisma. */
export interface EventRepository {
  create(data: CreateEventInput): Promise<EventRecord>;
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
} as const;

/** EventRepository backed by the Prisma database client. */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly db: PrismaClient) {}

  create(data: CreateEventInput): Promise<EventRecord> {
    return this.db.event.create({ data, select: EVENT_FIELDS });
  }
}
