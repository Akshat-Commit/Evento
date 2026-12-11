/**
 * Creates the admin account from the ADMIN_* settings in backend/.env.
 * Run with: npm run seed
 */
import { existsSync } from 'fs';
import { seedAdmin } from '../auth/admin.seed';
import { prisma } from '../db/prisma';

async function main(): Promise<void> {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }

  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
    throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env');
  }

  await seedAdmin(prisma, { name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD });
  console.log(`Admin account ready: ${ADMIN_EMAIL.toLowerCase()}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
