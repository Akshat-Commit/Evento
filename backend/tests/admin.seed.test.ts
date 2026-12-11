import request from 'supertest';
import { createApp } from '../src/app';
import { seedAdmin } from '../src/auth/admin.seed';
import { resetDatabase, testDb } from './helpers/db';

/**
 * Admins cannot sign up through the API (decision D1).
 * The seed script creates the one admin account from environment settings.
 */
describe('seedAdmin', () => {
  const app = createApp();
  const settings = { name: 'Evento Admin', email: 'admin@evento.test', password: 'admin-pass-123' };

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  it('creates an ADMIN account with a hashed password that can log in', async () => {
    await seedAdmin(testDb, settings);

    const saved = await testDb.user.findUnique({ where: { email: settings.email } });
    expect(saved?.role).toBe('ADMIN');
    expect(saved?.passwordHash).not.toBe(settings.password);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: settings.email, password: settings.password });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('ADMIN');
  });

  it('does not create a duplicate admin when run twice', async () => {
    await seedAdmin(testDb, settings);
    await seedAdmin(testDb, settings);

    expect(await testDb.user.count({ where: { email: settings.email } })).toBe(1);
  });
});
