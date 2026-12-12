import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../errors/app.errors';
import { EventRepository } from '../events/event.repository';
import { Clock } from '../shared/clock';
import { BOOKING_CANCELLED, EVENT_NOT_FOUND } from '../shared/domain';
import { ALREADY_CANCELLED, BookingRepository } from './booking.repository';
import { BookingRecord } from './booking.types';

export const EVENT_STARTED = 'Event has already started';
export const BOOKING_NOT_FOUND = 'Booking not found';
export const NOT_YOUR_BOOKING = 'You can only cancel your own bookings';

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
      totalPrice: roundToCents(event.ticketPrice * tickets),
    });
  }

  /**
   * Rules from the brief: only the owner may cancel (admins too, decision D8),
   * only once, and only before the event starts. The seats go back to the event.
   * Ownership is checked before status and start time, so a stranger only learns that the
   * booking exists (403 rather than 404, as the spec asks), never its status or event.
   */
  async cancel(userId: number, bookingId: number): Promise<BookingRecord> {
    const booking = await this.bookings.findById(bookingId);
    if (!booking) {
      throw new NotFoundError(BOOKING_NOT_FOUND);
    }
    if (booking.userId !== userId) {
      throw new ForbiddenError(NOT_YOUR_BOOKING);
    }
    if (booking.status === BOOKING_CANCELLED) {
      throw new ConflictError(ALREADY_CANCELLED);
    }
    if (booking.event.date <= this.clock.now()) {
      throw new ValidationError(EVENT_STARTED);
    }

    return this.bookings.cancelAndReturnSeats(booking);
  }

  /** The user's own bookings, confirmed and cancelled, newest first. */
  listMine(userId: number): Promise<BookingRecord[]> {
    return this.bookings.findByUser(userId);
  }
}

/** Rounds money to whole cents, so 19.99 x 3 is 59.97 rather than 59.96999999999999. */
function roundToCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}
