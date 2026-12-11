import { NotFoundError, ValidationError } from '../errors/app.errors';
import { EventRepository } from '../events/event.repository';
import { EVENT_NOT_FOUND } from '../events/events.service';
import { Clock } from '../shared/clock';
import { BookingRepository } from './booking.repository';
import { BookingRecord } from './booking.types';

export const EVENT_STARTED = 'Event has already started';

/** Business rules for booking tickets. Knows nothing about HTTP or Prisma. */
export class BookingsService {
  constructor(
    private readonly events: EventRepository,
    private readonly bookings: BookingRepository,
    private readonly clock: Clock,
  ) {}

  /**
   * Rules from the brief: the event must exist and not have started; the total is
   * the price at booking time x tickets; seats only drop if enough are left.
   */
  async book(userId: number, eventId: number, tickets: number): Promise<BookingRecord> {
    const event = await this.events.findById(eventId);
    if (!event) {
      throw new NotFoundError(EVENT_NOT_FOUND);
    }
    if (event.date <= this.clock.now()) {
      throw new ValidationError(EVENT_STARTED);
    }

    return this.bookings.createWithSeatDecrement({
      userId,
      eventId,
      tickets,
      totalPrice: toCents(event.ticketPrice * tickets),
    });
  }

  /** The user's own bookings, confirmed and cancelled, newest first. */
  listMine(userId: number): Promise<BookingRecord[]> {
    return this.bookings.findByUser(userId);
  }
}

/** Rounds money to whole cents, so 19.99 x 3 is 59.97 rather than 59.96999999999999. */
function toCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}
