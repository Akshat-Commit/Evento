import { ValidationError } from '../errors/app.errors';
import { RegisterInput } from './user.types';

/** Simple shape check: something@something.something, with no spaces. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MIN_PASSWORD_LENGTH = 8;

/**
 * Checks a register request body and returns only the fields we accept.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  const fields = (body ?? {}) as Record<string, unknown>;

  const name = requireText(fields.name, 'name');
  const email = requireText(fields.email, 'email');
  const password = requireText(fields.password, 'password');

  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError('Email is invalid');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  return { name, email, password };
}

/** Returns the value if it is non-blank text, otherwise throws "<field> is required". */
function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`${field} is required`);
  }
  return value;
}
