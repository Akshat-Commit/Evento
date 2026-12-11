import { ValidationError } from '../errors/app.errors';
import { asFields, isMissing } from '../shared/validation';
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

const TEXT_FIELDS = ['code', 'name', 'venue'] as const;

export const CATEGORY_ERROR = `Category must be one of ${CATEGORIES.join(', ')}`;

/** A sensible ceiling that also keeps the number inside the database's whole-number range. */
export const MAX_SEATS = 1_000_000;

/**
 * Checks a create-event request body and returns a clean CreateEventInput.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateCreateEventInput(body: unknown): CreateEventInput {
  const fields = asFields(body);

  for (const field of REQUIRED_FIELDS) {
    if (isMissing(fields[field])) {
      throw new ValidationError(`${field} is required`);
    }
  }

  for (const field of TEXT_FIELDS) {
    if (typeof fields[field] !== 'string') {
      throw new ValidationError(`${field} must be text`);
    }
  }

  const [code, name, venue] = TEXT_FIELDS.map((field) => (fields[field] as string).trim());
  const { category, date, ticketPrice, seatsAvailable } = fields;

  if (!CATEGORIES.includes(category as Category)) {
    throw new ValidationError(CATEGORY_ERROR);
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

  if ((seatsAvailable as number) > MAX_SEATS) {
    throw new ValidationError(`Seats available must be at most ${MAX_SEATS}`);
  }

  return {
    code,
    name,
    venue,
    category: category as Category,
    date: parsedDate,
    ticketPrice,
    seatsAvailable: seatsAvailable as number,
  };
}
