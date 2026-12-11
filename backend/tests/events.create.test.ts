import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';

describe('POST /api/events', () => {
  const app = createApp();

  /** A valid event body, one week in the future. */
  const validEvent = {
    code: 'ROCK-2027',
    name: 'Rock Night',
    venue: 'City Arena',
    category: 'concert',
    date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    ticketPrice: 499,
    seatsAvailable: 100,
  };

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  describe('authentication and authorization', () => {
    it('rejects a request without a token with 401 and "Authentication required"', async () => {
      const response = await request(app).post('/api/events').send(validEvent);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'Authentication required' });
    });

    it('rejects a tampered token (a user who edits their token to say ADMIN) with 401', async () => {
      const userToken = await registerAndLogin(app);
      const [header, payload, signature] = userToken.split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString());
      const forgedPayload = Buffer.from(JSON.stringify({ ...claims, role: 'ADMIN' })).toString('base64url');
      const forgedToken = [header, forgedPayload, signature].join('.');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${forgedToken}`)
        .send(validEvent);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'Authentication required' });
    });

    it('rejects an expired token with 401', async () => {
      const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
      const expiredToken = jwt.sign({ sub: 1, role: 'ADMIN', exp: oneMinuteAgo }, 'test-secret');

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${expiredToken}`)
        .send(validEvent);

      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: 'Authentication required' });
    });

    it('rejects a logged-in normal user with 403 and "Admin access required"', async () => {
      const userToken = await registerAndLogin(app);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validEvent);

      expect(response.status).toBe(403);
      expect(response.body).toEqual({ error: 'Admin access required' });
    });
  });

  describe('creating an event', () => {
    it('lets an admin create an event and returns 201 with the saved event and its id', async () => {
      const adminToken = await createAdminAndLogin(app);

      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validEvent);

      expect(response.status).toBe(201);
      expect(response.body.event).toEqual({ id: expect.any(Number), ...validEvent });
    });
  });
});
