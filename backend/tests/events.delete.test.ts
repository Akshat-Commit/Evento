import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent } from './helpers/events';

describe('DELETE /api/events/:id', () => {
  const app = createApp();
  let adminToken: string;
  let eventId: number;

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await createAdminAndLogin(app);
    eventId = (await createEvent({ name: 'Rock Night' })).id;
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Sends a delete as the admin. */
  const deleteAsAdmin = (id: number | string) =>
    request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`);

  it('lets an admin delete an event, which then no longer appears in the list', async () => {
    const response = await deleteAsAdmin(eventId);

    expect(response.status).toBe(204);
    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${adminToken}`);
    expect(list.body.events).toEqual([]);
    expect(await testDb.event.count()).toBe(0);
  });

  it.each([9999, 'abc'])('rejects deleting event %p, which does not exist, with 404', async (id) => {
    const response = await deleteAsAdmin(id);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Event not found' });
  });

  it('rejects a normal user with 403 and keeps the event', async () => {
    const userToken = await registerAndLogin(app);

    const response = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ error: 'Admin access required' });
    expect(await testDb.event.count()).toBe(1);
  });

  it('rejects a request without a token with 401 and keeps the event', async () => {
    const response = await request(app).delete(`/api/events/${eventId}`);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
    expect(await testDb.event.count()).toBe(1);
  });
});
