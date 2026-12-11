import bcrypt from 'bcryptjs';
import { Express } from 'express';
import request from 'supertest';
import { testDb } from './db';

const PASSWORD = 'secret123';

/** Registers a normal user through the API, logs them in and returns their token. */
export async function registerAndLogin(
  app: Express,
  email = 'user@example.com',
): Promise<string> {
  await request(app).post('/api/auth/register').send({ name: 'Normal User', email, password: PASSWORD });
  const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return response.body.token;
}

/** Puts an admin straight into the test database (admins cannot sign up), logs in and returns the token. */
export async function createAdminAndLogin(
  app: Express,
  email = 'admin@example.com',
): Promise<string> {
  await testDb.user.create({
    data: { name: 'Admin', email, passwordHash: await bcrypt.hash(PASSWORD, 4), role: 'ADMIN' },
  });
  const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return response.body.token;
}
