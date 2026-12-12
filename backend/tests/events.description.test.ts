import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';

describe('Event descriptions', () => {
  const app = createApp();
  let adminToken: string;

  /** A valid event body, one week in the future. */
  const validEvent = {
    code: 'FEST-2027',
    name: 'Summer Music Fest',
    venue: 'Indore, MP',
    category: 'concert',
    date: daysFromNow(7).toISOString(),
    ticketPrice: 1499,
    seatsAvailable: 500,
  };
  const about = 'Three days of live music, food stalls and art under the open sky.';

  beforeEach(async () => {
    await resetDatabase();
    adminToken = await createAdminAndLogin(app);
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  const createAsAdmin = (body: object) =>
    request(app).post('/api/events').set('Authorization', `Bearer ${adminToken}`).send(body);
  const updateAsAdmin = (id: number, body: object) =>
    request(app).put(`/api/events/${id}`).set('Authorization', `Bearer ${adminToken}`).send(body);

  it('lets an admin give a new event a short description, trimmed', async () => {
    const response = await createAsAdmin({ ...validEvent, description: `  ${about}  ` });

    expect(response.status).toBe(201);
    expect(response.body.event.description).toBe(about);
  });

  it('treats the description as optional: an event without one has description null', async () => {
    const response = await createAsAdmin(validEvent);

    expect(response.status).toBe(201);
    expect(response.body.event.description).toBeNull();
  });

  it('stores a blank description as null', async () => {
    const response = await createAsAdmin({ ...validEvent, description: '   ' });

    expect(response.status).toBe(201);
    expect(response.body.event.description).toBeNull();
  });

  it('rejects a description that is not text', async () => {
    const response = await createAsAdmin({ ...validEvent, description: 42 });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Description must be text' });
    expect(await testDb.event.count()).toBe(0);
  });

  it('rejects a description longer than 1000 characters', async () => {
    const response = await createAsAdmin({ ...validEvent, description: 'a'.repeat(1001) });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Description must be at most 1000 characters' });
  });

  it('lets an admin change the description of an existing event, and remove it with null', async () => {
    const event = await createEvent();

    const added = await updateAsAdmin(event.id, { description: about });
    expect(added.status).toBe(200);
    expect(added.body.event.description).toBe(about);

    const removed = await updateAsAdmin(event.id, { description: null });
    expect(removed.status).toBe(200);
    expect(removed.body.event.description).toBeNull();
  });

  it('shows the description to users in the event list and in search results', async () => {
    await createAsAdmin({ ...validEvent, description: about });
    const userToken = await registerAndLogin(app);

    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    const search = await request(app).get('/api/events/search?name=summer').set('Authorization', `Bearer ${userToken}`);

    expect(list.body.events[0].description).toBe(about);
    expect(search.body.events[0].description).toBe(about);
  });
});
