import { ValidationError } from '../errors/app.errors';
import { MAX_SEATS } from '../shared/limits';
import { asFields } from '../shared/validation';

/** Reads the ticket count from a booking request: a whole number of at least 1. */
export function validateTicketCount(body: unknown): number {
  const { tickets } = asFields(body);

  if (typeof tickets !== 'number' || !Number.isSafeInteger(tickets) || tickets < 1) {
    throw new ValidationError('Tickets must be a whole number of at least 1');
  }
  // No event can ever hold more seats than this, so a bigger request can never succeed.
  if (tickets > MAX_SEATS) {
    throw new ValidationError(`Tickets must be at most ${MAX_SEATS}`);
  }
  return tickets;
}
