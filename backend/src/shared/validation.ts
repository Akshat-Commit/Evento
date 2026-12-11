import { ValidationError } from '../errors/app.errors';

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

/** Reads a numeric id from a URL like /api/events/42. Returns null for anything else (e.g. "abc"). */
export function parseIdParam(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }
  const id = Number(value);
  return Number.isSafeInteger(id) ? id : null;
}
