import { apiRequest } from './client'

import type { Category } from '../events/categories'

export type { Category }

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
  /** Poster image: a /posters/ path or an https:// address; null or absent when there is none. */
  posterUrl?: string | null
  /** A short "About" text shown when booking; null or absent when there is none. */
  description?: string | null
}

/** Upcoming events, soonest first (GET /api/events). */
export async function listUpcomingEvents(token: string): Promise<EventSummary[]> {
  const { events } = await apiRequest<{ events: EventSummary[] }>('/events', { token })
  return events
}

/** Optional search filters (GET /api/events/search). Dates are plain days, YYYY-MM-DD. */
export interface EventFilters {
  name?: string
  venue?: string
  category?: Category
  dateFrom?: string
  dateTo?: string
  minPrice?: number
  maxPrice?: number
}

/** Upcoming events matching every given filter, soonest first. Empty filters are left out of the URL. */
export async function searchEvents(token: string, filters: EventFilters): Promise<EventSummary[]> {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') params.set(key, String(value))
  }
  const { events } = await apiRequest<{ events: EventSummary[] }>(`/events/search?${params}`, { token })
  return events
}

/** What an admin sends to create an event (backend CreateEventInput); `date` is an ISO string. */
export interface NewEvent {
  code: string
  name: string
  venue: string
  category: Category
  date: string
  ticketPrice: number
  seatsAvailable: number
  posterUrl?: string
  description?: string
}

/** Creates an event (POST /api/events, admin only). The server rejects a taken code with 409. */
export async function createEvent(token: string, input: NewEvent): Promise<EventSummary> {
  const { event } = await apiRequest<{ event: EventSummary }>('/events', { method: 'POST', body: input, token })
  return event
}

/**
 * The fields an admin may change on an event (backend partial update). Seats are left out on purpose:
 * they change through addSeats, so a typo cannot wipe out tickets already sold. A null poster or
 * description removes it.
 */
export type EventChanges = Partial<Omit<NewEvent, 'seatsAvailable' | 'posterUrl' | 'description'>> & {
  posterUrl?: string | null
  description?: string | null
}

/** Changes some fields of an event (PUT /api/events/:id, admin only); returns the saved event. */
export async function updateEvent(token: string, eventId: number, changes: EventChanges): Promise<EventSummary> {
  const { event } = await apiRequest<{ event: EventSummary }>(`/events/${eventId}`, { method: 'PUT', body: changes, token })
  return event
}

/**
 * Deletes an event (DELETE /api/events/:id, admin only). The server refuses with 409 while the event
 * has confirmed bookings; its cancelled bookings go with it.
 */
export async function deleteEvent(token: string, eventId: number): Promise<void> {
  await apiRequest<void>(`/events/${eventId}`, { method: 'DELETE', token })
}

/** Puts more seats on sale (POST /api/events/:id/add-seats, admin only); returns the event with its new count. */
export async function addSeats(token: string, eventId: number, seats: number): Promise<EventSummary> {
  const { event } = await apiRequest<{ event: EventSummary }>(`/events/${eventId}/add-seats`, {
    method: 'POST',
    body: { seats },
    token,
  })
  return event
}
