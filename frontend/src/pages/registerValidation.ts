import type { RegisterInput } from '../api/auth'

export type RegisterErrors = Partial<Record<keyof RegisterInput, string>>

/** Same shape check as the backend: something@something.something, with no spaces. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MIN_PASSWORD_LENGTH = 8

/** Checks the register form before calling the API, so obvious mistakes are caught instantly. */
export function validateRegister({ name, email, password }: RegisterInput): RegisterErrors {
  const errors: RegisterErrors = {}
  if (!name.trim()) errors.name = 'Name is required'
  if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address'
  if (password.length < MIN_PASSWORD_LENGTH) {
    errors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters`
  }
  return errors
}
