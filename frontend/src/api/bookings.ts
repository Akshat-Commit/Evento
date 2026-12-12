import { apiRequest } from './client'

/** A booking as the API returns it (backend BookingRecord); only the fields the UI uses are listed. */
export interface Booking {
  id: number
  eventId: number
  tickets: number
  totalPrice: number
  status: string
}

/** A booking in the user's list, with when it was made and the basic details of its event. */
export interface MyBooking extends Booking {
  /** ISO date and time the booking was made. */
  bookedAt: string
  event: { id: number; name: string; venue: string; date: string }
}

export const BOOKING_CONFIRMED = 'CONFIRMED'
export const BOOKING_CANCELLED = 'CANCELLED'

/** Books tickets for an event (POST /api/events/:id/book). The server checks seats and dates. */
export async function bookTickets(token: string, eventId: number, tickets: number): Promise<Booking> {
  const { booking } = await apiRequest<{ booking: Booking }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
    token,
  })
  return booking
}

/** The logged-in user's bookings, newest first (GET /api/bookings/me). */
export async function listMyBookings(token: string): Promise<MyBooking[]> {
  const { bookings } = await apiRequest<{ bookings: MyBooking[] }>('/bookings/me', { token })
  return bookings
}

/**
 * Cancels one of the user's bookings (POST /api/bookings/:id/cancel). The server allows it only
 * for the user who made it, before the event starts, and only once; its tickets go back on sale.
 */
export async function cancelBooking(token: string, bookingId: number): Promise<MyBooking> {
  const { booking } = await apiRequest<{ booking: MyBooking }>(`/bookings/${bookingId}/cancel`, {
    method: 'POST',
    token,
  })
  return booking
}
