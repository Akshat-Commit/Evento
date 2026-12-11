import express, { Express } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from './db/prisma';

/**
 * Builds the Express application.
 * Kept separate from server.ts so tests can use the app without opening a real port.
 */
export function createApp(): Express {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: { name, email, passwordHash },
    });

    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  });

  return app;
}
