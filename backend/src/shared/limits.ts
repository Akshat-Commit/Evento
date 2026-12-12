/**
 * Upper limits for numbers clients can send. They keep values sensible and inside
 * what the database can store, so huge inputs get a clear 400 instead of a crash.
 */
export const MAX_SEATS = 1_000_000;
export const MAX_TICKET_PRICE = 1_000_000;
