import jwt from 'jsonwebtoken';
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

  it('returns a token that identifies the user and their role', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: asha.password });

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    expect(payload.sub).toBe(response.body.user.id);
    expect(payload.role).toBe('USER');
  });

  it('rejects a wrong password with 401 and "Invalid email or password"', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid email or password' });
  });

  it('rejects an unknown email with the same message, so it does not reveal who has an account', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: asha.password });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Invalid email or password' });
  });

  it('logs in even when the email is typed with different capital letters', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@Example.com', password: asha.password });

    expect(response.status).toBe(200);
  });

  it.each([
    ['email', { password: 'secret123' }],
    ['password', { email: 'asha@example.com' }],
  ])('rejects a login without %s with 400 and "Email and password are required"', async (_missing, body) => {
    const response = await request(app).post('/api/auth/login').send(body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Email and password are required' });
  });

  it('never includes the password or its hash in the response', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: asha.email, password: asha.password });

    const body = JSON.stringify(response.body);
    expect(body).not.toContain(asha.password);
    expect(body).not.toContain('passwordHash');
  });
});
