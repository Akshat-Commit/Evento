import request from 'supertest';
import { createApp } from '../src/app';

describe('GET /api/health', () => {
  it('responds with 200 and status ok so we know the API is running', async () => {
    const app = createApp();

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});
