import express, { Express } from 'express';
import { prisma } from './db/prisma';
import { AuthController } from './auth/auth.controller';
import { createAuthRouter } from './auth/auth.routes';
import { AuthService } from './auth/auth.service';
import { BcryptPasswordHasher } from './auth/password.hasher';
import { JwtTokenService } from './auth/token.service';
import { PrismaUserRepository } from './auth/user.repository';
import { PrismaBookingRepository } from './bookings/booking.repository';
import { BookingsController } from './bookings/bookings.controller';
import { createBookingsRouter, createEventBookingRouter } from './bookings/bookings.routes';
import { BookingsService } from './bookings/bookings.service';
import { errorHandler } from './errors/error.handler';
import { PrismaEventRepository } from './events/event.repository';
import { EventsController } from './events/events.controller';
import { createEventsRouter } from './events/events.routes';
import { EventsService } from './events/events.service';
import { createRequireAuth } from './middleware/auth.middleware';
import { systemClock } from './shared/clock';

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

  const tokenService = new JwtTokenService(requireEnv('JWT_SECRET'));
  const authService = new AuthService(
    new PrismaUserRepository(prisma),
    new BcryptPasswordHasher(),
    tokenService,
  );
  app.use('/api/auth', createAuthRouter(new AuthController(authService)));

  const requireAuth = createRequireAuth(tokenService);
  const eventRepository = new PrismaEventRepository(prisma);
  const eventsService = new EventsService(eventRepository, systemClock);
  app.use('/api/events', createEventsRouter(new EventsController(eventsService), requireAuth));

  const bookingsService = new BookingsService(
    eventRepository,
    new PrismaBookingRepository(prisma),
    systemClock,
  );
  const bookingsController = new BookingsController(bookingsService);
  app.use('/api/events', createEventBookingRouter(bookingsController, requireAuth));
  app.use('/api/bookings', createBookingsRouter(bookingsController, requireAuth));

  app.use(errorHandler);

  return app;
}

/** Reads a required setting from the environment and fails fast at startup if it is missing. */
function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Environment variable ${name} is not set`);
  }
  return value;
}
