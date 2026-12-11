import { ValidationError } from '../errors/app.errors';
import { RegisterInput } from './user.types';

/**
 * Checks a register request body and returns only the fields we accept.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  const fields = (body ?? {}) as Record<string, unknown>;

  return {
    name: requireText(fields.name, 'name'),
    email: requireText(fields.email, 'email'),
    password: requireText(fields.password, 'password'),
  };
}

/** Returns the value if it is non-blank text, otherwise throws "<field> is required". */
function requireText(value: unknown, field: string): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ValidationError(`${field} is required`);
  }
  return value;
}
