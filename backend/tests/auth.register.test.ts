import request from 'supertest';
import { createApp } from '../src/app';
import { resetDatabase, testDb } from './helpers/db';

describe('POST /api/auth/register', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  it('creates a new user and returns 201 with the user details but never the password', async () => {
    const response = await request(app).post('/api/auth/register').send({
      name: 'Asha Rao',
      email: 'asha@example.com',
      password: 'secret123',
    });

    expect(response.status).toBe(201);
    expect(response.body.user).toEqual({
      id: expect.any(Number),
      name: 'Asha Rao',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(JSON.stringify(response.body)).not.toContain('secret123');
  });

  it('rejects a second registration with the same email with 409 and a clear error', async () => {
    const newUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'secret123' };
    await request(app).post('/api/auth/register').send(newUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...newUser, name: 'Someone Else' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Email is already registered' });
  });

  describe('validation', () => {
    it('rejects a registration without a name with 400 and "name is required"', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ email: 'asha@example.com', password: 'secret123' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'name is required' });
    });

    it('rejects a registration without an email with 400 and "email is required"', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha Rao', password: 'secret123' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'email is required' });
    });

    it('rejects a registration without a password with 400 and "password is required"', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha Rao', email: 'asha@example.com' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'password is required' });
    });

    it('rejects a registration with an invalid email format with 400 and "Email is invalid"', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha Rao', email: 'not-an-email', password: 'secret123' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Email is invalid' });
    });

    it('rejects a password shorter than 8 characters with 400 and a clear error', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha Rao', email: 'asha@example.com', password: 'short12' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Password must be at least 8 characters' });
    });

    it('does not save any user when the registration is rejected', async () => {
      await request(app)
        .post('/api/auth/register')
        .send({ name: 'Asha Rao', email: 'not-an-email', password: 'secret123' });

      expect(await testDb.user.count()).toBe(0);
    });
  });

  describe('roles', () => {
    it('always creates a USER, even if the request asks to be an ADMIN', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: 'Sneaky Sam',
        email: 'sam@example.com',
        password: 'secret123',
        role: 'ADMIN',
      });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');
      const saved = await testDb.user.findUnique({ where: { email: 'sam@example.com' } });
      expect(saved?.role).toBe('USER');
    });
  });
});
