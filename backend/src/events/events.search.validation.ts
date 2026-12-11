import { ValidationError } from '../errors/app.errors';
import { asFields, isMissing } from '../shared/validation';
import { CATEGORIES, Category, EventSearchFilters } from './event.types';
import { CATEGORY_ERROR } from './events.validation';

/**
 * Turns the search URL's query values (always text) into clean filters.
 * Empty values are ignored; anything invalid throws ValidationError.
 */
export function validateSearchQuery(query: unknown): EventSearchFilters {
  const fields = asFields(query);
  const filters: EventSearchFilters = {};

  const name = optionalText(fields.name, 'name');
  if (name !== undefined) filters.name = name;

  const venue = optionalText(fields.venue, 'venue');
  if (venue !== undefined) filters.venue = venue;

  const category = optionalText(fields.category, 'category');
  if (category !== undefined) {
    if (!CATEGORIES.includes(category as Category)) {
      throw new ValidationError(CATEGORY_ERROR);
    }
    filters.category = category as Category;
  }

  const dateFrom = optionalDate(fields.dateFrom, 'dateFrom', 'startOfDay');
  if (dateFrom) filters.dateFrom = dateFrom;

  const dateTo = optionalDate(fields.dateTo, 'dateTo', 'endOfDay');
  if (dateTo) filters.dateTo = dateTo;

  const minPrice = optionalPrice(fields.minPrice, 'minPrice');
  if (minPrice !== undefined) filters.minPrice = minPrice;

  const maxPrice = optionalPrice(fields.maxPrice, 'maxPrice');
  if (maxPrice !== undefined) filters.maxPrice = maxPrice;

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ValidationError('minPrice cannot be more than maxPrice');
  }
  if (dateFrom && dateTo && dateFrom > dateTo) {
    throw new ValidationError('dateFrom cannot be after dateTo');
  }

  return filters;
}

const PLAIN_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Returns trimmed text, or undefined when the value was not given or is empty. */
function optionalText(value: unknown, field: string): string | undefined {
  if (isMissing(value)) return undefined;
  if (typeof value !== 'string') {
    throw new ValidationError(`${field} must be text`);
  }
  return value.trim();
}

/**
 * Parses a full ISO date-time or a plain day (YYYY-MM-DD, UTC).
 * A plain day is widened to its first or last moment, so date ranges include whole days.
 */
function optionalDate(value: unknown, field: string, edge: 'startOfDay' | 'endOfDay'): Date | undefined {
  const text = optionalText(value, field);
  if (text === undefined) return undefined;

  const isPlainDay = PLAIN_DAY.test(text);
  const time = edge === 'startOfDay' ? 'T00:00:00.000Z' : 'T23:59:59.999Z';
  const date = new Date(isPlainDay ? `${text}${time}` : text);
  if (Number.isNaN(date.getTime())) {
    throw new ValidationError(`${field} is not a valid date`);
  }
  return date;
}

/** Parses a price of 0 or more, or undefined when not given. */
function optionalPrice(value: unknown, field: string): number | undefined {
  const text = optionalText(value, field);
  if (text === undefined) return undefined;

  const price = Number(text);
  if (!Number.isFinite(price) || price < 0) {
    throw new ValidationError(`${field} must be a number of 0 or more`);
  }
  return price;
}
