import { PrismaClient } from '@prisma/client';
import { CreateEventInput } from './event.types';

/**
 * Demo events for a fresh database, used for trying the app and for the README screenshots.
 * Their posters live in frontend/public/posters/. Times are IST (UTC+5:30).
 */
export const DEMO_EVENTS: readonly CreateEventInput[] = [
  {
    code: 'FEST-2027',
    name: 'Summer Music Fest',
    venue: 'Indore, MP',
    category: 'concert',
    date: new Date('2027-05-24T16:00:00+05:30'),
    ticketPrice: 1499,
    seatsAvailable: 500,
    posterUrl: '/posters/summer-music-fest.webp',
  },
  {
    code: 'ROCK-2027',
    name: 'The Indie Rock Night',
    venue: 'Phoenix Arena, Indore',
    category: 'concert',
    date: new Date('2027-05-27T19:00:00+05:30'),
    ticketPrice: 999,
    seatsAvailable: 300,
    posterUrl: '/posters/indie-rock-night.webp',
  },
  {
    code: 'TECH-2027',
    name: 'Tech Summit',
    venue: 'Brilliant Convention Center, Indore',
    category: 'conference',
    date: new Date('2027-07-10T10:00:00+05:30'),
    ticketPrice: 799,
    seatsAvailable: 400,
    posterUrl: '/posters/tech-summit.webp',
  },
  {
    code: 'SPORTS-2027',
    name: 'Indore Sports Fest',
    venue: 'Medicaps Sports Complex, Indore',
    category: 'sports',
    date: new Date('2027-08-15T09:00:00+05:30'),
    ticketPrice: 299,
    seatsAvailable: 800,
    posterUrl: '/posters/indore-sports-fest.webp',
  },
];

/**
 * Creates any demo event that is missing (matched by its code). Safe to run many times:
 * an event already there is left exactly as it is, so seats already booked are never reset.
 */
export async function seedDemoEvents(db: PrismaClient): Promise<void> {
  for (const event of DEMO_EVENTS) {
    await db.event.upsert({ where: { code: event.code }, create: event, update: {} });
  }
}
