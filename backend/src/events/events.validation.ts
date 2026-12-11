import { ValidationError } from '../errors/app.errors';
import { CATEGORIES, Category, CreateEventInput } from './event.types';

const REQUIRED_FIELDS = [
  'code',
  'name',
  'venue',
  'category',
  'date',
  'ticketPrice',
  'seatsAvailable',
] as const;

/**
 * Checks a create-event request body and returns a clean CreateEventInput.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateCreateEventInput(body: unknown): CreateEventInput {
  const fields = (body ?? {}) as Record<string, unknown>;

  for (const field of REQUIRED_FIELDS) {
    if (isMissing(fields[field])) {
      throw new ValidationError(`${field} is required`);
    }
  }

  const { code, name, venue, category, date, ticketPrice, seatsAvailable } = fields;

  if (!CATEGORIES.includes(category as Category)) {
    throw new ValidationError(`Category must be one of ${CATEGORIES.join(', ')}`);
  }

  const parsedDate = new Date(date as string);
  if (typeof date !== 'string' || Number.isNaN(parsedDate.getTime())) {
    throw new ValidationError('Date is invalid');
  }

  if (typeof ticketPrice !== 'number' || !Number.isFinite(ticketPrice) || ticketPrice < 0) {
    throw new ValidationError('Ticket price must be 0 or more');
  }

  if (!Number.isInteger(seatsAvailable) || (seatsAvailable as number) < 0) {
    throw new ValidationError('Seats available must be a whole number of 0 or more');
  }

  return {
    code: String(code).trim(),
    name: String(name).trim(),
    venue: String(venue).trim(),
    category: category as Category,
    date: parsedDate,
    ticketPrice,
    seatsAvailable: seatsAvailable as number,
  };
}

/** A field counts as missing when it is absent, null or blank text. */
function isMissing(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && value.trim() === '');
}
