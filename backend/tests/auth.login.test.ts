import request from 'supertest';
import { createApp } from '../src/app';
import { resetDatabase, testDb } from './helpers/db';

describe('POST /api/auth/login', () => {
  const app = createApp();
  const asha = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };

  beforeEach(async () => {
    await resetDatabase();
    await request(app).post('/api/auth/register').send(asha);
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  it('logs in with the right email and password and returns a token and the public user', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: asha.password });

    expect(response.status).toBe(200);
    expect(typeof response.body.token).toBe('string');
    expect(response.body.user).toEqual({
      id: expect.any(Number),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
    });
  });
});
