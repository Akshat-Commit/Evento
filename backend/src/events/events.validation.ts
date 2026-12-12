import { ValidationError } from '../errors/app.errors';
import { MAX_SEATS, MAX_TICKET_PRICE } from '../shared/limits';
import { asFields, isMissing } from '../shared/validation';
import { CATEGORIES, Category, CreateEventInput, UpdateEventInput } from './event.types';

export const CATEGORY_ERROR = `Category must be one of ${CATEGORIES.join(', ')}`;
export const POSTER_ERROR = 'Poster must be a /posters/ image or an https:// address';
export const MAX_POSTER_URL_LENGTH = 300;
export const MAX_DESCRIPTION_LENGTH = 1000;

/** A file directly inside /posters/ (no sub-folders, no leading dot, so no "../" tricks). */
const SITE_POSTER = /^\/posters\/[\w-][\w.-]*$/;

type EventField = keyof CreateEventInput;

/**
 * One rule per event field: takes the raw value from the request and returns the
 * clean value, or throws ValidationError. Create and update both use these rules,
 * so an event field is always checked the same way.
 */
const FIELD_RULES: { [K in EventField]: (value: unknown) => CreateEventInput[K] } = {
  code: (value) => requireTextField(value, 'code'),
  name: (value) => requireTextField(value, 'name'),
  venue: (value) => requireTextField(value, 'venue'),

  category: (value) => {
    if (!CATEGORIES.includes(value as Category)) {
      throw new ValidationError(CATEGORY_ERROR);
    }
    return value as Category;
  },

  date: (value) => {
    const date = new Date(value as string);
    if (typeof value !== 'string' || Number.isNaN(date.getTime())) {
      throw new ValidationError('Date is invalid');
    }
    return date;
  },

  ticketPrice: (value) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      throw new ValidationError('Ticket price must be 0 or more');
    }
    if (value > MAX_TICKET_PRICE) {
      throw new ValidationError(`Ticket price must be at most ${MAX_TICKET_PRICE}`);
    }
    return value;
  },

  seatsAvailable: (value) => {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      throw new ValidationError('Seats available must be a whole number of 0 or more');
    }
    if (value > MAX_SEATS) {
      throw new ValidationError(`Seats available must be at most ${MAX_SEATS}`);
    }
    return value;
  },

  // The poster ends up as an image address in the page, so only safe kinds are accepted.
  // null removes it.
  posterUrl: (value) => {
    if (value === null) {
      return null;
    }
    if (typeof value === 'string' && value.length > MAX_POSTER_URL_LENGTH) {
      throw new ValidationError(`Poster address must be at most ${MAX_POSTER_URL_LENGTH} characters`);
    }
    if (typeof value !== 'string' || !(SITE_POSTER.test(value) || isHttpsAddress(value))) {
      throw new ValidationError(POSTER_ERROR);
    }
    return value;
  },

  // Plain text shown as-is (React escapes it). Blank or null means "no description".
  description: (value) => {
    if (value === null) {
      return null;
    }
    if (typeof value !== 'string') {
      throw new ValidationError('Description must be text');
    }
    const text = value.trim();
    if (text.length > MAX_DESCRIPTION_LENGTH) {
      throw new ValidationError(`Description must be at most ${MAX_DESCRIPTION_LENGTH} characters`);
    }
    return text === '' ? null : text;
  },
};

/** Every event field, in the order they are checked. */
const EVENT_FIELDS = Object.keys(FIELD_RULES) as EventField[];

/** Fields that may be left out when creating an event. */
const OPTIONAL_FIELDS: EventField[] = ['posterUrl', 'description'];

/**
 * Checks a create-event request body: every field is required.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateCreateEventInput(body: unknown): CreateEventInput {
  const fields = asFields(body);

  for (const field of EVENT_FIELDS) {
    if (!OPTIONAL_FIELDS.includes(field) && isMissing(fields[field])) {
      throw new ValidationError(`${field} is required`);
    }
  }

  const sentFields = EVENT_FIELDS.filter((field) => !OPTIONAL_FIELDS.includes(field) || fields[field] !== undefined);
  return applyRules(fields, sentFields) as CreateEventInput;
}

/**
 * Checks an update-event request body: only the fields that were sent are checked
 * (decision D5: partial update). Unknown fields such as id are ignored.
 */
export function validateUpdateEventInput(body: unknown): UpdateEventInput {
  const fields = asFields(body);
  const sentFields = EVENT_FIELDS.filter((field) => fields[field] !== undefined);

  if (sentFields.length === 0) {
    throw new ValidationError('Nothing to update');
  }

  return applyRules(fields, sentFields);
}

/** Runs each listed field through its rule and collects the clean values. */
function applyRules(fields: Record<string, unknown>, toCheck: EventField[]): UpdateEventInput {
  const clean: Record<string, unknown> = {};
  for (const field of toCheck) {
    clean[field] = FIELD_RULES[field](fields[field]);
  }
  return clean as UpdateEventInput;
}

/** True for a well-formed https:// address. */
function isHttpsAddress(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Text fields must be non-blank text; returns it trimmed. */
function requireTextField(value: unknown, field: string): string {
  if (isMissing(value)) {
    throw new ValidationError(`${field} is required`);
  }
  if (typeof value !== 'string') {
    throw new ValidationError(`${field} must be text`);
  }
  return value.trim();
}

/** Reads the number of seats to add: a whole number from 1 up to MAX_SEATS. */
export function validateSeatsToAdd(body: unknown): number {
  const { seats } = asFields(body);

  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new ValidationError('Seats must be a whole number of at least 1');
  }
  if (seats > MAX_SEATS) {
    throw new ValidationError(`Seats must be at most ${MAX_SEATS}`);
  }
  return seats;
}
