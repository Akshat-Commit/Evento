import { execSync } from 'child_process';
import { rmSync } from 'fs';
import path from 'path';

/** Throwaway SQLite file used only by the test suite (never the dev or production database). */
const TEST_DB_FILE = path.join(__dirname, '..', '..', 'prisma', 'test.db');

/**
 * Runs once before the whole test run: start from a brand-new test database
 * and apply the same migrations the real app uses.
 */
export default function globalSetup(): void {
  rmSync(TEST_DB_FILE, { force: true });
  rmSync(`${TEST_DB_FILE}-journal`, { force: true });

  execSync('npx prisma migrate deploy', {
    env: { ...process.env, DATABASE_URL: 'file:./test.db' },
    stdio: 'ignore',
  });
}
