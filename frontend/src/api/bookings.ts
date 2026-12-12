import { apiRequest } from './client'

/** A booking as the API returns it (backend BookingRecord); only the fields the UI uses are listed. */
export interface Booking {
  id: number
  eventId: number
  tickets: number
  totalPrice: number
  status: string
}

/** Books tickets for an event (POST /api/events/:id/book). The server checks seats and dates. */
export async function bookTickets(token: string, eventId: number, tickets: number): Promise<Booking> {
  const { booking } = await apiRequest<{ booking: Booking }>(`/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
    token,
  })
  return booking
}
