import { PrismaClient } from '@prisma/client';

/** Prisma client that tests use to set up and inspect the test database. */
export const testDb = new PrismaClient();

/** Empty every table so each test starts from a clean slate (child tables first). */
export async function resetDatabase(): Promise<void> {
  await testDb.booking.deleteMany();
  await testDb.event.deleteMany();
  await testDb.user.deleteMany();
}
