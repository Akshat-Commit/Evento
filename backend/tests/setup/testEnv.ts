/**
 * Runs before every test file: point Prisma at the throwaway test database
 * and give the app a fixed JWT secret (long enough to pass the startup check).
 */
process.env.DATABASE_URL = 'file:./test.db';
process.env.JWT_SECRET = 'test-secret-that-is-at-least-32-characters-long';
