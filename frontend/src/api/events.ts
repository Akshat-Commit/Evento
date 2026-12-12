import { apiRequest } from './client'

export type Category = 'concert' | 'conference' | 'sports' | 'theatre'

/** An event as the API lists it (backend EVENT_FIELDS). `date` is an ISO string. */
export interface EventSummary {
  id: number
  code: string
  name: string
  venue: string
  category: Category
  date: string
  ticketPrice: number
  seatsAvailable: number
}

/** Upcoming events, soonest first (GET /api/events). */
export async function listUpcomingEvents(token: string): Promise<EventSummary[]> {
  const { events } = await apiRequest<{ events: EventSummary[] }>('/events', { token })
  return events
}
