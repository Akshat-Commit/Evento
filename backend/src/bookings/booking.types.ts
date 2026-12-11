export const BOOKING_CONFIRMED = 'CONFIRMED';
export const BOOKING_CANCELLED = 'CANCELLED';

/** A booking as returned to clients, with the basic details of its event. */
export interface BookingRecord {
  id: number;
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
  bookedAt: Date;
  status: string;
  event: { id: number; name: string; venue: string; date: Date };
}

/** What the service asks the repository to save. */
export interface NewBooking {
  userId: number;
  eventId: number;
  tickets: number;
  totalPrice: number;
}
