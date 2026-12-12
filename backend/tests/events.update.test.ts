import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';

describe('PUT /api/events/:id', () => {
  const app = createApp();
  let adminToken: string;
  let eventId: number;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await createAdminAndLogin(app);
    const event = await createEvent({
      code: 'ROCK-1',
      name: 'Rock Night',
      venue: 'City Arena',
      category: 'concert',
      date: daysFromNow(7),
      ticketPrice: 250,
      seatsAvailable: 100,
    });
    eventId = event.id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Sends an update as the admin. */
  const updateAsAdmin = (id: number | string, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`).send(body);

  /** The event as it is stored right now. */
  const storedEvent = () => testDb.event.findUnique({ where: { id: eventId } });

  it('lets an admin change only some fields and keeps the rest as they were', async () => {
    const before = await storedEvent();

    const response = await updateAsAdmin(eventId, { name: 'Rock Night Deluxe', ticketPrice: 300 });

    expect(response.status).toBe(200);
    expect(response.body.event).toEqual({
      id: eventId,
      code: 'ROCK-1',
      name: 'Rock Night Deluxe',
      venue: 'City Arena',
      category: 'concert',
      date: before!.date.toISOString(),
      ticketPrice: 300,
      seatsAvailable: 100,
      posterUrl: null,
      description: null,
    });
    expect(await storedEvent()).toMatchObject({ name: 'Rock Night Deluxe', ticketPrice: 300, venue: 'City Arena' });
  });

  it('rejects changing the code to one another event already uses, and leaves the event unchanged', async () => {
    await createEvent({ code: 'JAZZ-1', name: 'Jazz Evening' });
    const before = await storedEvent();

    const response = await updateAsAdmin(eventId, { code: 'JAZZ-1', name: 'Renamed' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ error: 'Event code already exists' });
    expect(await storedEvent()).toEqual(before);
  });

  it('allows sending the event its own code unchanged', async () => {
    const response = await updateAsAdmin(eventId, { code: 'ROCK-1', name: 'Rock Night II' });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ code: 'ROCK-1', name: 'Rock Night II' });
  });

  it.each([
    [{ ticketPrice: -1 }, 'Ticket price must be 0 or more'],
    [{ category: 'party' }, 'Category must be one of concert, conference, sports, theatre'],
    [{ date: 'not-a-date' }, 'Date is invalid'],
    [{ name: '   ' }, 'name is required'],
    [{ seatsAvailable: 2.5 }, 'Seats available must be a whole number of 0 or more'],
  ])('rejects the invalid update %p with 400 and leaves the event unchanged', async (body, message) => {
    const before = await storedEvent();

    const response = await updateAsAdmin(eventId, body);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: message });
    expect(await storedEvent()).toEqual(before);
  });

  it.each([9999, 'abc'])('rejects updating event %p, which does not exist, with 404', async (id) => {
    const response = await updateAsAdmin(id, { name: 'Ghost' });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('rejects an update with nothing to change with 400', async () => {
    const response = await updateAsAdmin(eventId, {});

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Nothing to update' });
  });

  it('rejects a normal user with 403 and leaves the event unchanged', async () => {
    const userToken = await registerAndLogin(app);
    const before = await storedEvent();

    const response = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
    expect(await storedEvent()).toEqual(before);
  });

  it('rejects a request without a token with 401', async () => {
    const response = await request(app).put(`/api/events/${eventId}`).send({ name: 'Anon' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });
});
