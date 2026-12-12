/**
 * Names that both the events and the bookings modules use. Keeping them here means
 * neither module has to import the other's files just to share a word.
 */
export const EVENT_NOT_FOUND = 'Event not found';

/** A booking's status: it is CONFIRMED when made and becomes CANCELLED when cancelled. */
export const BOOKING_CONFIRMED = 'CONFIRMED';
export const BOOKING_CANCELLED = 'CANCELLED';
