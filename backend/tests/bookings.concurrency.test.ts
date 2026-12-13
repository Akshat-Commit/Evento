import request from 'supertest';
import { createApp } from '../src/app';
import { PrismaBookingRepository } from '../src/bookings/booking.repository';
import { createUserAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent } from './helpers/events';

/**
 * Seat integrity when many people book at the same moment.
 * These tests prove the booking transaction from slice B9 can never oversell.
 */
describe('booking seats under simultaneous requests', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Logs in `count` different users and returns their tokens. */
  const loginUsers = async (count: number): Promise<string[]> => {
    const tokens: string[] = [];
    for (let i = 1; i <= count; i++) {
      tokens.push(await createUserAndLogin(app, `rush${i}@example.com`));
    }
    return tokens;
  };

  /** Every user tries to book `tickets` for the event at the same moment. */
  const rush = (tokens: string[], eventId: number, tickets: number) =>
    Promise.all(
      tokens.map((token) =>
        request(app)
          .post(`/api/events/${eventId}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send({ tickets }),
      ),
    );

  it('lets only the bookings that fit succeed when 5 users book 2 of 5 seats at once', async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const tokens = await loginUsers(5);

    const responses = await rush(tokens, event.id, 2);

    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 400, 400, 400]);
    responses
      .filter((r) => r.status === 400)
      .forEach((r) => expect(r.body).toEqual({ error: 'Not enough seats available' }));
  });

  it('never lets the seats go below zero, and answers every booking cleanly, even with a bigger rush', async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const tokens = await loginUsers(10);

    const responses = await rush(tokens, event.id, 2);

    // Each person is told "booked" or "not enough seats": nobody gets a server error from the rush.
    const statuses = responses.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 201, 400, 400, 400, 400, 400, 400, 400, 400]);
    const after = await testDb.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(after.seatsAvailable).toBe(1);
  });

  it('keeps confirmed tickets plus remaining seats equal to the original seats', async () => {
    const event = await createEvent({ seatsAvailable: 5 });
    const tokens = await loginUsers(6);

    await rush(tokens, event.id, 2);

    const after = await testDb.event.findUniqueOrThrow({ where: { id: event.id } });
    const booked = await testDb.booking.aggregate({
      where: { eventId: event.id, status: 'CONFIRMED' },
      _sum: { tickets: true },
    });
    expect((booked._sum.tickets ?? 0) + after.seatsAvailable).toBe(5);
  });

  it('saves nothing and keeps the seats when the booking fails after the seats were taken', async () => {
    const event = await createEvent({ seatsAvailable: 5, ticketPrice: 100 });
    const repository = new PrismaBookingRepository(testDb);

    // No user 999999 exists, so the booking insert fails AFTER the seats were subtracted.
    await expect(
      repository.createWithSeatDecrement({ userId: 999999, eventId: event.id, tickets: 2, totalPrice: 200 }),
    ).rejects.toThrow();

    const after = await testDb.event.findUniqueOrThrow({ where: { id: event.id } });
    expect(after.seatsAvailable).toBe(5);
    expect(await testDb.booking.count()).toBe(0);
  });
});
