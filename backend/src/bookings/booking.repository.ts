import { PrismaClient } from '@prisma/client';
import { WriteQueue } from '../db/write.queue';
import { ConflictError, ValidationError } from '../errors/app.errors';
import { BOOKING_CANCELLED, BOOKING_CONFIRMED } from '../shared/domain';
import { BookingRecord, NewBooking } from './booking.types';

export const NOT_ENOUGH_SEATS = 'Not enough seats available';
export const ALREADY_CANCELLED = 'Booking is already cancelled';

/** Storage operations for bookings. The service depends on this interface, not on Prisma. */
export interface BookingRepository {
  /**
   * Takes the tickets from the event's seats and saves the booking, as one unit:
   * either both happen or neither does. Throws ValidationError if there are not enough seats.
   */
  createWithSeatDecrement(booking: NewBooking): Promise<BookingRecord>;
  /** All of one user's bookings (any status), newest first. */
  findByUser(userId: number): Promise<BookingRecord[]>;
  findById(id: number): Promise<BookingRecord | null>;
  /**
   * Marks a confirmed booking CANCELLED and gives its tickets back to the event, as one
   * unit. Throws ConflictError if it was already cancelled (e.g. by a second click).
   */
  cancelAndReturnSeats(booking: BookingRecord): Promise<BookingRecord>;
}

/** The booking fields we return, plus the event details a client needs to show it. */
const BOOKING_FIELDS = {
  id: true,
  userId: true,
  eventId: true,
  tickets: true,
  totalPrice: true,
  bookedAt: true,
  status: true,
  event: { select: { id: true, name: true, venue: true, date: true } },
} as const;

/**
 * BookingRepository backed by the Prisma database client. Booking and cancelling change seats,
 * so their transactions go through one WriteQueue and never compete for SQLite's write lock.
 */
export class PrismaBookingRepository implements BookingRepository {
  private readonly writes = new WriteQueue();

  constructor(private readonly db: PrismaClient) {}

  createWithSeatDecrement(booking: NewBooking): Promise<BookingRecord> {
    return this.writes.run(() => this.db.$transaction(async (tx) => {
      // Check and subtract in ONE statement: the row only changes if enough seats
      // are left at that moment, so two bookings at once can never oversell.
      const { count } = await tx.event.updateMany({
        where: { id: booking.eventId, seatsAvailable: { gte: booking.tickets } },
        data: { seatsAvailable: { decrement: booking.tickets } },
      });
      if (count === 0) {
        throw new ValidationError(NOT_ENOUGH_SEATS);
      }

      return tx.booking.create({ data: booking, select: BOOKING_FIELDS });
    }));
  }

  findByUser(userId: number): Promise<BookingRecord[]> {
    return this.db.booking.findMany({
      where: { userId },
      // id breaks ties, so bookings made in the same moment keep a fixed order.
      orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
      select: BOOKING_FIELDS,
    });
  }

  findById(id: number): Promise<BookingRecord | null> {
    return this.db.booking.findUnique({ where: { id }, select: BOOKING_FIELDS });
  }

  cancelAndReturnSeats(booking: BookingRecord): Promise<BookingRecord> {
    return this.writes.run(() => this.db.$transaction(async (tx) => {
      // Flip the status only if it is still CONFIRMED, in ONE statement: of two cancels
      // at the same moment only one can win, so the seats come back exactly once.
      const { count } = await tx.booking.updateMany({
        where: { id: booking.id, status: BOOKING_CONFIRMED },
        data: { status: BOOKING_CANCELLED },
      });
      if (count === 0) {
        throw new ConflictError(ALREADY_CANCELLED);
      }

      await tx.event.update({
        where: { id: booking.eventId },
        data: { seatsAvailable: { increment: booking.tickets } },
      });
      return tx.booking.findUniqueOrThrow({ where: { id: booking.id }, select: BOOKING_FIELDS });
    }));
  }
}
