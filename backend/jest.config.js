/** Jest setup: run TypeScript tests in Node using ts-jest, against a separate SQLite test database. */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  testMatch: ['**/*.test.ts'],
  globalSetup: '<rootDir>/tests/setup/globalSetup.ts',
  setupFiles: ['<rootDir>/tests/setup/testEnv.ts'],
  collectCoverageFrom: ['src/**/*.ts', '!src/server.ts'],
};
