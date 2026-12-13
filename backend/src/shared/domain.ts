/**
 * Names that both the events and the bookings modules use. Keeping them here means
 * neither module has to import the other's files just to share a word.
 */
export const EVENT_NOT_FOUND = 'Event not found';

/** A booking's status: it is CONFIRMED when made and becomes CANCELLED when cancelled. */
export const BOOKING_CONFIRMED = 'CONFIRMED';
export const BOOKING_CANCELLED = 'CANCELLED';

/**
 * Events have a start time but no end time, so a show counts as live for this long after it starts.
 * Live shows stay listed (marked "Live now" in the app) but can no longer be booked or cancelled.
 */
export const LIVE_FOR_MS = 3 * 60 * 60 * 1000;
