import request from 'supertest';
import { createApp } from '../src/app';
import { registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow, hoursAgo } from './helpers/events';

describe('GET /api/bookings/me', () => {
  const app = createApp();
  let myToken: string;
  let myId: number;
  let otherId: number;

  beforeEach(async () => {
    await resetDatabase();
    myToken = await registerAndLogin(app, 'me@example.com');
    await registerAndLogin(app, 'other@example.com');
    myId = (await testDb.user.findUniqueOrThrow({ where: { email: 'me@example.com' } })).id;
    otherId = (await testDb.user.findUniqueOrThrow({ where: { email: 'other@example.com' } })).id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Puts a booking straight into the database, so tests control its time and status. */
  const createBooking = (data: {
    userId: number;
    eventId: number;
    tickets?: number;
    bookedAt?: Date;
    status?: string;
  }) =>
    testDb.booking.create({
      data: { tickets: 1, totalPrice: 100, bookedAt: new Date(), status: 'CONFIRMED', ...data },
    });

  /** Fetches my bookings as the logged-in user. */
  const myBookings = () =>
    request(app).get('/api/bookings/me').set('Authorization', `Bearer ${myToken}`);

  it('shows all of my bookings, both confirmed and cancelled', async () => {
    const event = await createEvent();
    await createBooking({ userId: myId, eventId: event.id, status: 'CONFIRMED' });
    await createBooking({ userId: myId, eventId: event.id, status: 'CANCELLED' });

    const response = await myBookings();

    expect(response.status).toBe(200);
    expect(response.body.bookings.map((b: { status: string }) => b.status).sort()).toEqual([
      'CANCELLED',
      'CONFIRMED',
    ]);
  });

  it('never shows bookings made by other users', async () => {
    const event = await createEvent();
    const mine = await createBooking({ userId: myId, eventId: event.id });
    await createBooking({ userId: otherId, eventId: event.id });

    const response = await myBookings();

    expect(response.body.bookings.map((b: { id: number }) => b.id)).toEqual([mine.id]);
  });

  it('includes the event name, venue and date with the booking details', async () => {
    const event = await createEvent({ name: 'Rock Night', venue: 'City Arena', date: daysFromNow(4) });
    const booking = await createBooking({ userId: myId, eventId: event.id, tickets: 3 });

    const response = await myBookings();

    expect(response.body.bookings).toEqual([
      {
        id: booking.id,
        userId: myId,
        eventId: event.id,
        tickets: 3,
        totalPrice: 100,
        bookedAt: booking.bookedAt.toISOString(),
        status: 'CONFIRMED',
        event: { id: event.id, name: 'Rock Night', venue: 'City Arena', date: event.date.toISOString() },
      },
    ]);
  });

  it('lists my bookings newest first', async () => {
    const event = await createEvent();
    const oldest = await createBooking({ userId: myId, eventId: event.id, bookedAt: hoursAgo(48) });
    const newest = await createBooking({ userId: myId, eventId: event.id, bookedAt: hoursAgo(1) });
    const middle = await createBooking({ userId: myId, eventId: event.id, bookedAt: hoursAgo(24) });

    const response = await myBookings();

    expect(response.body.bookings.map((b: { id: number }) => b.id)).toEqual([newest.id, middle.id, oldest.id]);
  });

  it('returns an empty list when I have no bookings', async () => {
    const response = await myBookings();

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ bookings: [] });
  });

  it('rejects a request without a token with 401', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });
});
