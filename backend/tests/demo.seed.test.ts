import request from 'supertest';
import { createApp } from '../src/app';
import { DEMO_EVENTS, seedDemoEvents } from '../src/events/demo.seed';
import { registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';

/** `npm run seed:demo` fills a fresh database with the demo events shown in the README screenshots. */
describe('seedDemoEvents', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  it('creates the four demo events with their posters, listed for users soonest first', async () => {
    await seedDemoEvents(testDb);
    const userToken = await registerAndLogin(app);

    const response = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

    expect(response.body.events).toEqual([
      {
        id: expect.any(Number),
        code: 'FEST-2027',
        name: 'Summer Music Fest',
        venue: 'Indore, MP',
        category: 'concert',
        date: '2027-05-24T10:30:00.000Z',
        ticketPrice: 1499,
        seatsAvailable: 500,
        posterUrl: '/posters/summer-music-fest.webp',
        description: null,
      },
      {
        id: expect.any(Number),
        code: 'ROCK-2027',
        name: 'The Indie Rock Night',
        venue: 'Phoenix Arena, Indore',
        category: 'concert',
        date: '2027-05-27T13:30:00.000Z',
        ticketPrice: 999,
        seatsAvailable: 300,
        posterUrl: '/posters/indie-rock-night.webp',
        description: null,
      },
      {
        id: expect.any(Number),
        code: 'TECH-2027',
        name: 'Tech Summit',
        venue: 'Brilliant Convention Center, Indore',
        category: 'conference',
        date: '2027-07-10T04:30:00.000Z',
        ticketPrice: 799,
        seatsAvailable: 400,
        posterUrl: '/posters/tech-summit.webp',
        description: null,
      },
      {
        id: expect.any(Number),
        code: 'SPORTS-2027',
        name: 'Indore Sports Fest',
        venue: 'Medicaps Sports Complex, Indore',
        category: 'sports',
        date: '2027-08-15T03:30:00.000Z',
        ticketPrice: 299,
        seatsAvailable: 800,
        posterUrl: '/posters/indore-sports-fest.webp',
        description: null,
      },
    ]);
  });

  it('is safe to run again: no duplicates, and events already there are left as they are', async () => {
    await seedDemoEvents(testDb);
    await testDb.event.update({ where: { code: 'FEST-2027' }, data: { seatsAvailable: 480 } });

    await seedDemoEvents(testDb);

    expect(await testDb.event.count()).toBe(DEMO_EVENTS.length);
    expect(await testDb.event.findUnique({ where: { code: 'FEST-2027' } })).toMatchObject({ seatsAvailable: 480 });
  });
});
