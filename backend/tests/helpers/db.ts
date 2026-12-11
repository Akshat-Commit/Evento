import { PrismaClient } from '@prisma/client';

/** Prisma client that tests use to set up and inspect the test database. */
export const testDb = new PrismaClient();

/** Empty every table so each test starts from a clean slate. */
export async function resetDatabase(): Promise<void> {
  await testDb.user.deleteMany();
}
