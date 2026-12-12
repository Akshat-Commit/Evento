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
  const registered = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Normal User', email, password: PASSWORD });
  failUnless(registered.status === 201, 'register', registered.status);
  return login(app, email);
}

/** Puts an admin straight into the test database (admins cannot sign up), logs in and returns the token. */
export function createAdminAndLogin(app: Express, email = 'admin@example.com'): Promise<string> {
  return insertUserAndLogin(app, email, 'ADMIN');
}

/**
 * Puts a normal user straight into the test database with a cheap password hash, logs in
 * and returns the token. Much faster than registering, for tests that need many users.
 */
export function createUserAndLogin(app: Express, email: string): Promise<string> {
  return insertUserAndLogin(app, email, 'USER');
}

async function insertUserAndLogin(app: Express, email: string, role: string): Promise<string> {
  await testDb.user.create({
    data: { name: role === 'ADMIN' ? 'Admin' : 'Test User', email, passwordHash: await bcrypt.hash(PASSWORD, 4), role },
  });
  return login(app, email);
}

/** Logs in with the shared test password and returns the token. */
async function login(app: Express, email: string): Promise<string> {
  const response = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  failUnless(response.status === 200, 'login', response.status);
  return response.body.token;
}

/** Makes a broken helper fail loudly instead of quietly returning an undefined token. */
function failUnless(ok: boolean, step: string, status: number): void {
  if (!ok) {
    throw new Error(`Test helper ${step} failed with status ${status}`);
  }
}
