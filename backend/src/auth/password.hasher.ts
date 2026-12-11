import bcrypt from 'bcryptjs';

/** Turns a plain password into a one-way hash that is safe to store. */
export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
}

const SALT_ROUNDS = 10;

export class BcryptPasswordHasher implements PasswordHasher {
  hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
  }
}
