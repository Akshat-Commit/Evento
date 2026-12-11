import { NotFoundError, ValidationError } from '../errors/app.errors';

/** Treats any request body as a bag of unknown fields (a missing body becomes empty). */
export function asFields(body: unknown): Record<string, unknown> {
  return (body ?? {}) as Record<string, unknown>;
}

/** True for text that has at least one non-space character. */
export function isNonBlankText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/** True when a field was not given: absent, null, or blank text. */
export function isMissing(value: unknown): boolean {
  return value === undefined || value === null || (typeof value === 'string' && !isNonBlankText(value));
}

/** Returns the value if it is non-blank text, otherwise throws "<field> is required". */
export function requireText(value: unknown, field: string): string {
  if (!isNonBlankText(value)) {
    throw new ValidationError(`${field} is required`);
  }
  return value;
}

/**
 * Reads a numeric id from a URL like /api/events/42. Anything else (e.g. "abc")
 * can never match a record, so it is reported as not found with the given message.
 */
export function requireIdParam(value: unknown, notFoundMessage: string): number {
  const id = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
  if (!Number.isSafeInteger(id)) {
    throw new NotFoundError(notFoundMessage);
  }
  return id;
}
