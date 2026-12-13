import request from 'supertest';
import { createApp } from '../src/app';
import { registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow, hoursAgo } from './helpers/events';

describe('GET /api/events', () => {
  const app = createApp();
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    userToken = await registerAndLogin(app);
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Lists events as a logged-in normal user. */
  const listEvents = () => request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

  it('shows a logged-in user all events that are still in the future', async () => {
    await createEvent({ name: 'Jazz Evening', date: daysFromNow(3) });
    await createEvent({ name: 'Tech Summit', date: daysFromNow(10) });

    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(response.body.events.map((e: { name: string }) => e.name)).toEqual([
      'Jazz Evening',
      'Tech Summit',
    ]);
  });

  it('keeps listing a show for its first 3 hours, while it is live, ahead of the upcoming ones', async () => {
    await createEvent({ name: 'Next Week', date: daysFromNow(7) });
    await createEvent({ name: 'Started An Hour Ago', date: hoursAgo(1) });

    const response = await listEvents();

    expect(response.body.events.map((e: { name: string }) => e.name)).toEqual(['Started An Hour Ago', 'Next Week']);
  });

  it('stops listing a show once it is over (started more than 3 hours ago)', async () => {
    await createEvent({ name: 'Started 4 Hours Ago', date: hoursAgo(4) });
    await createEvent({ name: 'Next Week', date: daysFromNow(7) });

    const response = await listEvents();

    expect(response.body.events.map((e: { name: string }) => e.name)).toEqual(['Next Week']);
  });

  it('lists events soonest first', async () => {
    await createEvent({ name: 'In 30 days', date: daysFromNow(30) });
    await createEvent({ name: 'In 2 days', date: daysFromNow(2) });
    await createEvent({ name: 'In 10 days', date: daysFromNow(10) });

    const response = await listEvents();

    expect(response.body.events.map((e: { name: string }) => e.name)).toEqual([
      'In 2 days',
      'In 10 days',
      'In 30 days',
    ]);
  });

  it('returns each event with exactly its public fields', async () => {
    const event = await createEvent({
      code: 'CONF-1',
      name: 'Dev Conf',
      venue: 'Expo Hall',
      category: 'conference',
      date: daysFromNow(5),
      ticketPrice: 1500,
      seatsAvailable: 0,
    });

    const response = await listEvents();

    expect(response.body.events).toEqual([
      {
        id: event.id,
        code: 'CONF-1',
        name: 'Dev Conf',
        venue: 'Expo Hall',
        category: 'conference',
        date: event.date.toISOString(),
        ticketPrice: 1500,
        seatsAvailable: 0,
        posterUrl: null,
        description: null,
      },
    ]);
  });

  it('returns an empty list when there are no upcoming events', async () => {
    const response = await listEvents();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ events: [] });
  });

  it('rejects a request without a token with 401', async () => {
    const response = await request(app).get('/api/events');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });
});
