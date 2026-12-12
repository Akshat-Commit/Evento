import { PrismaClient } from '@prisma/client';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './auth.validation';
import { BcryptPasswordHasher } from './password.hasher';
import { ADMIN_ROLE } from './user.types';

export interface AdminSettings {
  name: string;
  email: string;
  password: string;
}

/**
 * Creates the admin account if it does not exist yet (decision D1: nobody can
 * sign up as an admin). Safe to run many times: an existing admin is left as is.
 *
 * If a normal user already owns the admin email, it refuses rather than promoting
 * them: whoever registered that account chose its password, not the operator.
 */
export async function seedAdmin(db: PrismaClient, settings: AdminSettings): Promise<void> {
  const email = settings.email.trim().toLowerCase();
  const { length } = settings.password;
  // The admin is the most powerful account, so it gets at least the same rules as everyone else.
  if (length < MIN_PASSWORD_LENGTH || length > MAX_PASSWORD_LENGTH) {
    throw new Error(
      `ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters and at most ${MAX_PASSWORD_LENGTH}`,
    );
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.role !== ADMIN_ROLE) {
      throw new Error(`${email} is already registered as a normal user; choose another ADMIN_EMAIL`);
    }
    return;
  }

  const passwordHash = await new BcryptPasswordHasher().hash(settings.password);
  await db.user.create({
    data: { name: settings.name, email, passwordHash, role: ADMIN_ROLE },
  });
}
