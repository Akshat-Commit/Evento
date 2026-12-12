import request from 'supertest';
import { createApp } from '../src/app';
import { PrismaBookingRepository } from '../src/bookings/booking.repository';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow, hoursAgo } from './helpers/events';

describe('POST /api/bookings/:id/cancel', () => {
  const app = createApp();
  let ownerToken: string;
  let eventId: number;
  let bookingId: number;

  beforeEach(async () => {
    await resetDatabase();
    ownerToken = await registerAndLogin(app, 'owner@example.com');
    eventId = (await createEvent({ date: daysFromNow(7), seatsAvailable: 100 })).id;

    const booked = await request(app)
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ tickets: 3 });
    bookingId = booked.body.booking.id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Cancels a booking with the given token. */
  const cancel = (id: number | string, token = ownerToken) =>
    request(app).post(`/api/bookings/${id}/cancel`).set('Authorization', `Bearer ${token}`);

  const seatsLeft = async (id = eventId) =>
    (await testDb.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  const statusOf = async (id = bookingId) =>
    (await testDb.booking.findUniqueOrThrow({ where: { id } })).status;

  it('lets the owner cancel a confirmed booking for an upcoming event', async () => {
    const response = await cancel(bookingId);

    expect(response.status).toBe(200);
    expect(response.body.booking).toMatchObject({ id: bookingId, status: 'CANCELLED', tickets: 3 });
    expect(await statusOf()).toBe('CANCELLED');
  });

  it("returns the booking's tickets to the event's seats", async () => {
    expect(await seatsLeft()).toBe(97);

    await cancel(bookingId);

    expect(await seatsLeft()).toBe(100);
  });

  it('forbids another user from cancelling it, and nothing changes', async () => {
    const strangerToken = await registerAndLogin(app, 'stranger@example.com');

    const response = await cancel(bookingId, strangerToken);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'You can only cancel your own bookings' });
    expect(await statusOf()).toBe('CONFIRMED');
    expect(await seatsLeft()).toBe(97);
  });

  it('forbids an admin who does not own the booking from cancelling it', async () => {
    const adminToken = await createAdminAndLogin(app);

    const response = await cancel(bookingId, adminToken);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'You can only cancel your own bookings' });
    expect(await statusOf()).toBe('CONFIRMED');
  });

  it('rejects cancelling twice, and the seats do not go up again', async () => {
    await cancel(bookingId);

    const second = await cancel(bookingId);

    expect(second.status).toBe(409);
    expect(second.body).toEqual({ error: 'Booking is already cancelled' });
    expect(await seatsLeft()).toBe(100);
  });

  it('rejects cancelling once the event has started, and nothing changes', async () => {
    const owner = await testDb.user.findUniqueOrThrow({ where: { email: 'owner@example.com' } });
    const started = await createEvent({ date: hoursAgo(1), seatsAvailable: 10 });
    const booking = await testDb.booking.create({
      data: { userId: owner.id, eventId: started.id, tickets: 2, totalPrice: 200 },
    });

    const response = await cancel(booking.id);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Event has already started' });
    expect(await statusOf(booking.id)).toBe('CONFIRMED');
    expect(await seatsLeft(started.id)).toBe(10);
  });

  it.each([9999, 'abc', '99999999999'])('rejects cancelling booking %p, which does not exist, with 404', async (id) => {
    const response = await cancel(id);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Booking not found' });
  });

  it('rejects cancelling without a token with 401', async () => {
    const response = await request(app).post(`/api/bookings/${bookingId}/cancel`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
    expect(await statusOf()).toBe('CONFIRMED');
  });

  it('returns the seats only once when the owner double-clicks cancel', async () => {
    const [first, second] = await Promise.all([cancel(bookingId), cancel(bookingId)]);

    expect([first.status, second.status].sort()).toEqual([200, 409]);
    expect(await seatsLeft()).toBe(100);
  });

  it('returns the seats exactly once when several cancels hit the database at the same moment', async () => {
    const repository = new PrismaBookingRepository(testDb);
    const booking = (await repository.findById(bookingId))!;

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, () => repository.cancelAndReturnSeats(booking)),
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(await seatsLeft()).toBe(100);
  });
});
