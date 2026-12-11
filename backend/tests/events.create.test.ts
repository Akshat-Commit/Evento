import request from 'supertest';
import { createApp } from '../src/app';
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
  });
});
