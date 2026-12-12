import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent } from './helpers/events';

describe('POST /api/events/:id/add-seats', () => {
  const app = createApp();
  let adminToken: string;
  let eventId: number;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await createAdminAndLogin(app);
    eventId = (await createEvent({ seatsAvailable: 10 })).id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Adds seats as the admin. */
  const addSeatsAsAdmin = (id: number | string, body: object) =>
    request(app).post(`/api/events/${id}/add-seats`).set('Authorization', `Bearer ${adminToken}`).send(body);

  /** The seats an event has right now. */
  const seatsOf = async (id = eventId) =>
    (await testDb.event.findUniqueOrThrow({ where: { id } })).seatsAvailable;

  it('lets an admin add seats, raising seats available by that amount', async () => {
    const response = await addSeatsAsAdmin(eventId, { seats: 15 });

    expect(response.status).toBe(200);
    expect(response.body.event).toMatchObject({ id: eventId, seatsAvailable: 25 });
    expect(await seatsOf()).toBe(25);
  });

  it.each([[{ seats: 0 }], [{ seats: -3 }], [{ seats: 2.5 }], [{ seats: 'ten' }], [{}]])(
    'rejects invalid seats %p with 400 and leaves seats unchanged',
    async (body) => {
      const response = await addSeatsAsAdmin(eventId, body);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ error: 'Seats must be a whole number of at least 1' });
      expect(await seatsOf()).toBe(10);
    },
  );

  it('rejects adding more than 1,000,000 seats at once with 400', async () => {
    const response = await addSeatsAsAdmin(eventId, { seats: 5_000_000_000 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Seats must be at most 1000000' });
    expect(await seatsOf()).toBe(10);
  });

  it('rejects adding seats that would push the total above 1,000,000, leaving seats unchanged', async () => {
    const nearlyFullId = (await createEvent({ seatsAvailable: 999_999 })).id;

    const response = await addSeatsAsAdmin(nearlyFullId, { seats: 2 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Seats available must be at most 1000000' });
    expect(await seatsOf(nearlyFullId)).toBe(999_999);
  });

  it.each([9999, 'abc'])('rejects adding seats to event %p, which does not exist, with 404', async (id) => {
    const response = await addSeatsAsAdmin(id, { seats: 5 });

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('rejects a normal user with 403 and leaves seats unchanged', async () => {
    const userToken = await registerAndLogin(app);

    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 5 });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
    expect(await seatsOf()).toBe(10);
  });

  it('lets a sold-out event be booked again after seats are added', async () => {
    const soldOutId = (await createEvent({ seatsAvailable: 0 })).id;
    const userToken = await registerAndLogin(app);
    const bookOne = () =>
      request(app)
        .post(`/api/events/${soldOutId}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 1 });

    expect((await bookOne()).status).toBe(400);

    await addSeatsAsAdmin(soldOutId, { seats: 3 });

    expect((await bookOne()).status).toBe(201);
    expect(await seatsOf(soldOutId)).toBe(2);
  });
});
