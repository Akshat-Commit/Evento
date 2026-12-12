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

    it.each(['abc', 'not.a.jwt', 'Bearer'])(
      'rejects a garbage token %p with 401',
      async (garbage) => {
        const response = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${garbage}`)
          .send(validEvent);

        expect(response.status).toBe(401);
        expect(response.body).toEqual({ error: 'Authentication required' });
      },
    );

    it('rejects an expired token with 401', async () => {
      const oneMinuteAgo = Math.floor(Date.now() / 1000) - 60;
      const expiredToken = jwt.sign({ sub: 1, role: 'ADMIN', exp: oneMinuteAgo }, process.env.JWT_SECRET!);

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
      expect(await testDb.event.count()).toBe(0);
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
      expect(response.body.event).toEqual({ id: expect.any(Number), ...validEvent, posterUrl: null, description: null });
    });
  });

  describe('validation', () => {
    let adminToken: string;

    beforeEach(async () => {
      adminToken = await createAdminAndLogin(app);
    });

    /** Sends a create request as the admin. */
    const createAsAdmin = (body: object) =>
      request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(body);

    it.each(['code', 'name', 'venue', 'category', 'date', 'ticketPrice', 'seatsAvailable'])(
      'rejects an event without %s with 400 and "<field> is required"',
      async (field) => {
        const { [field as keyof typeof validEvent]: _removed, ...withoutField } = validEvent;

        const response = await createAsAdmin(withoutField);

        expect(response.status).toBe(400);
        expect(response.body).toEqual({ error: `${field} is required` });
      },
    );

    it.each(['code', 'name', 'venue'])('rejects a %s that is not text with 400', async (field) => {
      const response = await createAsAdmin({ ...validEvent, [field]: { not: 'text' } });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: `${field} must be text` });
    });

    it('accepts a free event (price 0) and a sold-out event (0 seats)', async () => {
      const response = await createAsAdmin({ ...validEvent, ticketPrice: 0, seatsAvailable: 0 });

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({ ticketPrice: 0, seatsAvailable: 0 });
    });

    it('rejects a ticket price above 1,000,000 with 400', async () => {
      const response = await createAsAdmin({ ...validEvent, ticketPrice: 1e308 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Ticket price must be at most 1000000' });
    });

    it('rejects more than 1,000,000 seats with 400 instead of crashing', async () => {
      const response = await createAsAdmin({ ...validEvent, seatsAvailable: 10_000_000_000 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Seats available must be at most 1000000' });
    });

    it('rejects a category that is not concert, conference, sports or theatre', async () => {
      const response = await createAsAdmin({ ...validEvent, category: 'party' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Category must be one of concert, conference, sports, theatre',
      });
    });

    it('rejects a date that is not a real date', async () => {
      const response = await createAsAdmin({ ...validEvent, date: 'not-a-date' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Date is invalid' });
    });

    it('rejects a negative ticket price', async () => {
      const response = await createAsAdmin({ ...validEvent, ticketPrice: -1 });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Ticket price must be 0 or more' });
    });

    it.each([-5, 2.5])('rejects %p seats (must be a whole number of 0 or more)', async (seats) => {
      const response = await createAsAdmin({ ...validEvent, seatsAvailable: seats });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'Seats available must be a whole number of 0 or more',
      });
    });

    it('rejects an event code that already exists with 409 "Event code already exists"', async () => {
      await createAsAdmin(validEvent);

      const response = await createAsAdmin({ ...validEvent, name: 'Another Event' });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({ error: 'Event code already exists' });
    });

    it('does not save anything when a create is rejected', async () => {
      await createAsAdmin(validEvent);

      await createAsAdmin({ ...validEvent, name: 'Duplicate Code' });
      await createAsAdmin({ ...validEvent, code: 'NEW-CODE', ticketPrice: -1 });

      expect(await testDb.event.count()).toBe(1);
    });
  });
});
