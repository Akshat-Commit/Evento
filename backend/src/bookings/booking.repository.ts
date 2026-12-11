import { PrismaClient } from '@prisma/client';
import { ValidationError } from '../errors/app.errors';
import { BookingRecord, NewBooking } from './booking.types';

export const NOT_ENOUGH_SEATS = 'Not enough seats available';

/** Storage operations for bookings. The service depends on this interface, not on Prisma. */
export interface BookingRepository {
  /**
   * Takes the tickets from the event's seats and saves the booking, as one unit:
   * either both happen or neither does. Throws ValidationError if there are not enough seats.
   */
  createWithSeatDecrement(booking: NewBooking): Promise<BookingRecord>;
  /** All of one user's bookings (any status), newest first. */
  findByUser(userId: number): Promise<BookingRecord[]>;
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

/** BookingRepository backed by the Prisma database client. */
export class PrismaBookingRepository implements BookingRepository {
  constructor(private readonly db: PrismaClient) {}

  createWithSeatDecrement(booking: NewBooking): Promise<BookingRecord> {
    return this.db.$transaction(async (tx) => {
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
    });
  }

  findByUser(userId: number): Promise<BookingRecord[]> {
    return this.db.booking.findMany({
      where: { userId },
      orderBy: { bookedAt: 'desc' },
      select: BOOKING_FIELDS,
    });
  }
}
