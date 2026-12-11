import { ValidationError } from '../errors/app.errors';
import { LoginInput, RegisterInput } from './user.types';

/** Simple shape check: something@something.something, with no spaces. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const MIN_PASSWORD_LENGTH = 8;

/** bcrypt only uses the first 72 bytes of a password, so longer ones are rejected. */
const MAX_PASSWORD_LENGTH = 72;

/**
 * Checks a register request body and returns only the fields we accept.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  const fields = asFields(body);

  const name = requireText(fields.name, 'name').trim();
  const email = normalizeEmail(requireText(fields.email, 'email'));
  const password = requireText(fields.password, 'password');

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

function asFields(body: unknown): Record<string, unknown> {
  return (body ?? {}) as Record<string, unknown>;
}

function isNonBlankText(value: unknown): value is string {
  return typeof value === 'string' && value.trim() !== '';
}

/** Returns the value if it is non-blank text, otherwise throws "<field> is required". */
function requireText(value: unknown, field: string): string {
  if (!isNonBlankText(value)) {
    throw new ValidationError(`${field} is required`);
  }
  return value;
}
