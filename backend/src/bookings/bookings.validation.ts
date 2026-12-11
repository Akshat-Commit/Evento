import { ValidationError } from '../errors/app.errors';
import { asFields } from '../shared/validation';

/** Reads the ticket count from a booking request: a whole number of at least 1. */
export function validateTicketCount(body: unknown): number {
  const { tickets } = asFields(body);

  if (typeof tickets !== 'number' || !Number.isSafeInteger(tickets) || tickets < 1) {
    throw new ValidationError('Tickets must be a whole number of at least 1');
  }
  return tickets;
}
