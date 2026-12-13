import type { EventSummary } from '../api/events'

/**
 * Events have a start time but no end time, so a show counts as live for this long after it starts,
 * and as over after that. The server uses the same window (LIVE_FOR_MS in backend/src/shared/domain.ts).
 */
export const LIVE_FOR_MS = 3 * 60 * 60 * 1000

/** Whether an event has started and is still within its live window. */
export function isLive(date: string, now = Date.now()): boolean {
  const startsAt = new Date(date).getTime()
  return startsAt <= now && now - startsAt < LIVE_FOR_MS
}

/**
 * Why an event cannot be booked any more, or null when it can. The one rule behind every Book button
 * (cards and spotlight); the server checks the same things when the booking is sent.
 */
export function unavailableReason(event: EventSummary, now = Date.now()): 'Sold out' | 'Booking closed' | 'Started' | null {
  if (isLive(event.date, now)) return 'Booking closed'
  if (new Date(event.date).getTime() <= now) return 'Started'
  if (event.seatsAvailable <= 0) return 'Sold out'
  return null
}
