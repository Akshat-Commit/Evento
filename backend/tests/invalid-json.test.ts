import request from 'supertest';
import { createApp } from '../src/app';

describe('a request with a broken JSON body', () => {
  const app = createApp();

  it('is rejected with 400 and a clear message instead of a server error', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": "a@b.com", ');

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Request body is not valid JSON' });
  });
});
