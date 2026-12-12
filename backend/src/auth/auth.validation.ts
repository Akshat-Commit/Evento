import { ValidationError } from '../errors/app.errors';
import { asFields, isNonBlankText, requireText } from '../shared/validation';
import { LoginInput, RegisterInput } from './user.types';

/** Simple shape check: something@something.something, with no spaces. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MIN_PASSWORD_LENGTH = 8;

/** bcrypt only uses the first 72 bytes of a password, so longer ones are rejected. */
export const MAX_PASSWORD_LENGTH = 72;

const MAX_NAME_LENGTH = 100;

/**
 * Checks a register request body and returns only the fields we accept.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  const fields = asFields(body);

  const name = requireText(fields.name, 'name').trim();
  const email = normalizeEmail(requireText(fields.email, 'email'));
  const password = requireText(fields.password, 'password');

  if (name.length > MAX_NAME_LENGTH) {
    throw new ValidationError(`Name must be at most ${MAX_NAME_LENGTH} characters`);
  }

  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError('Email is invalid');
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at most ${MAX_PASSWORD_LENGTH} characters`);
  }

  return { name, email, password };
}

/** Checks a login request body: both email and password must be present. */
export function validateLoginInput(body: unknown): LoginInput {
  const { email, password } = asFields(body);

  if (!isNonBlankText(email) || !isNonBlankText(password)) {
    throw new ValidationError('Email and password are required');
  }

  return { email: normalizeEmail(email), password };
}

/** Emails are case-insensitive, so we always store and compare them trimmed and lowercase. */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}
