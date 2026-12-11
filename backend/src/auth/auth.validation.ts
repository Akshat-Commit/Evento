import { ValidationError } from '../errors/app.errors';
import { RegisterInput } from './user.types';

/**
 * Checks a register request body and returns only the fields we accept.
 * Throws ValidationError with a clear message for the first problem found.
 */
export function validateRegisterInput(body: unknown): RegisterInput {
  const { name, email, password } = (body ?? {}) as Record<string, unknown>;

  if (typeof name !== 'string' || name.trim() === '') {
    throw new ValidationError('name is required');
  }

  return { name, email: email as string, password: password as string };
}
