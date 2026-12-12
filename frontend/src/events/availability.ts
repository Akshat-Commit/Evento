import type { EventSummary } from '../api/events'

/**
 * Why an event cannot be booked any more, or null when it can. The one rule behind every Book button
 * (cards and spotlight); the server checks the same things when the booking is sent.
 */
export function unavailableReason(event: EventSummary, now = Date.now()): 'Sold out' | 'Started' | null {
  if (new Date(event.date).getTime() <= now) return 'Started'
  if (event.seatsAvailable <= 0) return 'Sold out'
  return null
}
