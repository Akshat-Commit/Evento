import express, { Express } from 'express';
import { prisma } from './db/prisma';
import { AuthController } from './auth/auth.controller';
import { createAuthRouter } from './auth/auth.routes';
import { AuthService } from './auth/auth.service';
import { BcryptPasswordHasher } from './auth/password.hasher';
import { PrismaUserRepository } from './auth/user.repository';
import { errorHandler } from './errors/error.handler';

/**
 * Builds the Express application and wires each layer together:
 * routes → controller → service → repository.
 * Kept separate from server.ts so tests can use the app without opening a real port.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const authService = new AuthService(new PrismaUserRepository(prisma), new BcryptPasswordHasher());
  app.use('/api/auth', createAuthRouter(new AuthController(authService)));

  app.use(errorHandler);

  return app;
}
