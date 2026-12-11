import { PrismaClient } from '@prisma/client';
import { ADMIN_ROLE } from '../middleware/auth.middleware';
import { BcryptPasswordHasher } from './password.hasher';

export interface AdminSettings {
  name: string;
  email: string;
  password: string;
}

/**
 * Creates the admin account if it does not exist yet (decision D1: nobody can
 * sign up as an admin). Safe to run many times: an existing admin is left as is.
 */
export async function seedAdmin(db: PrismaClient, settings: AdminSettings): Promise<void> {
  const email = settings.email.trim().toLowerCase();
  const passwordHash = await new BcryptPasswordHasher().hash(settings.password);

  await db.user.upsert({
    where: { email },
    create: { name: settings.name, email, passwordHash, role: ADMIN_ROLE },
    update: {},
  });
}
