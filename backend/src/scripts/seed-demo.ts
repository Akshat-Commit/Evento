/**
 * Adds the demo events (with posters) to the database in backend/.env.
 * Run with: npm run seed:demo
 */
import { existsSync } from 'fs';
import { prisma } from '../db/prisma';
import { DEMO_EVENTS, seedDemoEvents } from '../events/demo.seed';

async function main(): Promise<void> {
  if (existsSync('.env')) {
    process.loadEnvFile('.env');
  }

  await seedDemoEvents(prisma);
  console.log(`Demo events ready: ${DEMO_EVENTS.map((event) => event.name).join(', ')}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
