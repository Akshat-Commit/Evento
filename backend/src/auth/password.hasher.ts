import bcrypt from 'bcryptjs';

/** Turns a plain password into a one-way hash that is safe to store, and checks passwords against it. */
export interface PasswordHasher {
  hash(plainPassword: string): Promise<string>;
  /**
   * Checks a password against a stored hash. Pass null when there is no user:
   * the check still runs (and returns false) so both cases take the same time.
   */
  compare(plainPassword: string, passwordHash: string | null): Promise<boolean>;
}

const SALT_ROUNDS = 10;

/** A real bcrypt hash of a random value, used only to spend the same time when no user exists. */
const DUMMY_HASH = bcrypt.hashSync('evento-timing-equaliser', SALT_ROUNDS);

export class BcryptPasswordHasher implements PasswordHasher {
  hash(plainPassword: string): Promise<string> {
    return bcrypt.hash(plainPassword, SALT_ROUNDS);
  }

  async compare(plainPassword: string, passwordHash: string | null): Promise<boolean> {
    const matches = await bcrypt.compare(plainPassword, passwordHash ?? DUMMY_HASH);
    return passwordHash !== null && matches;
  }
}
