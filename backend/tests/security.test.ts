import request from 'supertest';
import { createApp } from '../src/app';
import { seedAdmin } from '../src/auth/admin.seed';
import { resetDatabase, testDb } from './helpers/db';

/** Hardening found by the backend security review. */
describe('security hardening', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  describe('login brute-force protection', () => {
    const app = createApp();
    const login = (email: string, password: string) =>
      request(app).post('/api/auth/login').send({ email, password });

    beforeEach(async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Victim', email: 'victim@example.com', password: 'right-password' });
    });

    it('blocks further logins for that email with 429 after 5 failed attempts, even with the right password', async () => {
      for (let attempt = 1; attempt <= 5; attempt++) {
        expect((await login('victim@example.com', 'wrong-guess')).status).toBe(401);
      }

      const blocked = await login('victim@example.com', 'right-password');

      expect(blocked.status).toBe(429);
      expect(blocked.body).toEqual({ error: 'Too many failed login attempts, try again later' });
    });

    it('does not block other accounts', async () => {
      for (let attempt = 1; attempt <= 5; attempt++) {
        await login('victim@example.com', 'wrong-guess');
      }
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Other', email: 'other@example.com', password: 'other-password' });

      expect((await login('other@example.com', 'other-password')).status).toBe(200);
    });
  });

  describe('JWT secret strength', () => {
    const original = process.env.JWT_SECRET;
    afterEach(() => {
      process.env.JWT_SECRET = original;
    });

    it('refuses to start with a JWT secret shorter than 32 characters', () => {
      process.env.JWT_SECRET = 'too-short-secret';

      expect(() => createApp()).toThrow('JWT_SECRET must be at least 32 characters');
    });
  });

  describe('admin seed password', () => {
    it('refuses an admin password shorter than 8 characters and creates nothing', async () => {
      await expect(
        seedAdmin(testDb, { name: 'Admin', email: 'admin@evento.test', password: 'admin' }),
      ).rejects.toThrow('ADMIN_PASSWORD must be at least 8 characters');

      expect(await testDb.user.count()).toBe(0);
    });
  });

  describe('request bodies', () => {
    const app = createApp();

    it('rejects a body over 100 KB with 413 and a clear message instead of a server error', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'x'.repeat(200_000), email: 'big@example.com', password: 'password1' });

      expect(response.status).toBe(413);
      expect(response.body).toEqual({ error: 'Request body is too large' });
    });

    it('rejects a body in an unsupported character set with 415 instead of a server error', async () => {
      const response = await request(app)
        .post('/api/auth/login')
        .set('Content-Type', 'application/json; charset=latin-9')
        .send('{"email":"a@b.com","password":"secret123"}');

      expect(response.status).toBe(415);
      expect(response.body.error).toEqual(expect.any(String));
    });

    it('rejects a name longer than 100 characters', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'x'.repeat(101), email: 'long@example.com', password: 'password1' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Name must be at most 100 characters' });
    });
  });

  describe('response headers', () => {
    it('does not advertise Express and tells browsers not to guess content types', async () => {
      const response = await request(createApp()).get('/api/health');

      expect(response.headers['x-powered-by']).toBeUndefined();
      expect(response.headers['x-content-type-options']).toBe('nosniff');
    });
  });
});
