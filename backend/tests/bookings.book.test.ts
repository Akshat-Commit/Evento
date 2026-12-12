import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow, hoursAgo } from './helpers/events';

describe('POST /api/events/:id/book', () => {
  const app = createApp();
  let userToken: string;
  let eventId: number;

  beforeEach(async () => {
    await resetDatabase();
    userToken = await registerAndLogin(app, 'booker@example.com');
    eventId = (
      await createEvent({ name: 'Rock Night', venue: 'City Arena', date: daysFromNow(7), ticketPrice: 250, seatsAvailable: 100 })
    ).id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Books tickets as the logged-in user. */
  const book = (id: number | string, body: object) =>
    request(app).post(`/api/events/${id}/book`).set('Authorization', `Bearer ${userToken}`).send(body);

  /** The seats an event has left right now. */
  const seatsLeft = async (id = eventId) =>
    (await testDb.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('books tickets and returns a confirmed booking with the user, event, tickets, total and time', async () => {
    const user = await testDb.user.findUniqueOrThrow({ where: { email: 'booker@example.com' } });
    const event = await testDb.event.findUniqueOrThrow({ where: { id: eventId } });

    const response = await book(eventId, { tickets: 3 });

    expect(response.status).toBe(201);
    expect(response.body.booking).toEqual({
      id: expect.any(Number),
      userId: user.id,
      eventId,
      tickets: 3,
      totalPrice: 750,
      bookedAt: expect.any(String),
      status: 'CONFIRMED',
      event: { id: eventId, name: 'Rock Night', venue: 'City Arena', date: event.date.toISOString() },
    });
    expect(await testDb.booking.count()).toBe(1);
  });

  it('reduces the event seats by the number of tickets booked', async () => {
    await book(eventId, { tickets: 3 });

    expect(await seatsLeft()).toBe(97);
  });

  it('rounds the total price to whole cents (19.99 x 3 = 59.97)', async () => {
    const cheapId = (await createEvent({ ticketPrice: 19.99 })).id;

    const response = await book(cheapId, { tickets: 3 });

    expect(response.body.booking.totalPrice).toBe(59.97);
  });

  it.each([[{ tickets: 0 }], [{ tickets: -1 }], [{ tickets: 1.5 }], [{ tickets: 'two' }], [{}]])(
    'rejects invalid tickets %p with 400, leaving seats unchanged and saving nothing',
    async (body) => {
      const response = await book(eventId, body);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Tickets must be a whole number of at least 1' });
      expect(await seatsLeft()).toBe(100);
      expect(await testDb.booking.count()).toBe(0);
    },
  );

  it('rejects booking more tickets than the seats left, leaving seats unchanged', async () => {
    const smallId = (await createEvent({ seatsAvailable: 5 })).id;

    const response = await book(smallId, { tickets: 6 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Not enough seats available' });
    expect(await seatsLeft(smallId)).toBe(5);
    expect(await testDb.booking.count()).toBe(0);
  });

  it('lets a user book exactly the seats that are left, leaving 0', async () => {
    const smallId = (await createEvent({ seatsAvailable: 5 })).id;

    const response = await book(smallId, { tickets: 5 });

    expect(response.status).toBe(201);
    expect(await seatsLeft(smallId)).toBe(0);
  });

  it('rejects more than 1,000,000 tickets with 400 instead of crashing', async () => {
    const response = await book(eventId, { tickets: 9_000_000_000_000_000 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Tickets must be at most 1000000' });
    expect(await seatsLeft()).toBe(100);
  });

  it('rejects booking an event that has already started, leaving seats unchanged', async () => {
    const startedId = (await createEvent({ date: hoursAgo(1), seatsAvailable: 50 })).id;

    const response = await book(startedId, { tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Event has already started' });
    expect(await seatsLeft(startedId)).toBe(50);
    expect(await testDb.booking.count()).toBe(0);
  });

  it.each([9999, 'abc'])('rejects booking event %p, which does not exist, with 404', async (id) => {
    const response = await book(id, { tickets: 1 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('rejects booking without a token with 401', async () => {
    const response = await request(app).post(`/api/events/${eventId}/book`).send({ tickets: 1 });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
    expect(await seatsLeft()).toBe(100);
  });

  it('keeps the original total when the admin changes the ticket price later', async () => {
    const booked = await book(eventId, { tickets: 2 });
    const adminToken = await createAdminAndLogin(app);

    const priceChange = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 999 });
    expect(priceChange.status).toBe(200);

    const saved = await testDb.booking.findUniqueOrThrow({ where: { id: booked.body.booking.id } });
    expect(saved.totalPrice).toBe(500);
  });
});
