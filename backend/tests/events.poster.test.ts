import request from 'supertest';
import { createApp } from '../src/app';
import { createAdminAndLogin, registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow } from './helpers/events';

describe('Event posters', () => {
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

  it('lets an admin give a new event a poster from the site', async () => {
    const response = await createAsAdmin({ ...validEvent, posterUrl: '/posters/summer-music-fest.webp' });

    expect(response.status).toBe(201);
    expect(response.body.event.posterUrl).toBe('/posters/summer-music-fest.webp');
  });

  it('accepts a poster hosted at an https:// address', async () => {
    const response = await createAsAdmin({ ...validEvent, posterUrl: 'https://images.example.com/fest.jpg' });

    expect(response.status).toBe(201);
    expect(response.body.event.posterUrl).toBe('https://images.example.com/fest.jpg');
  });

  it('treats the poster as optional: an event without one has posterUrl null', async () => {
    const response = await createAsAdmin(validEvent);

    expect(response.status).toBe(201);
    expect(response.body.event.posterUrl).toBeNull();
  });

  it.each([
    ['javascript:alert(1)'],
    ['http://images.example.com/fest.jpg'],
    ['posters/fest.webp'],
    ['/posters/../../backend/.env'],
    ['/uploads/fest.webp'],
    [42],
  ])('rejects the poster %p with 400 and a clear message', async (posterUrl) => {
    const response = await createAsAdmin({ ...validEvent, posterUrl });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Poster must be a /posters/ image or an https:// address' });
    expect(await testDb.event.count()).toBe(0);
  });

  it('rejects a poster address longer than 300 characters', async () => {
    const response = await createAsAdmin({ ...validEvent, posterUrl: `https://example.com/${'a'.repeat(290)}.jpg` });

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: 'Poster address must be at most 300 characters' });
  });

  it('lets an admin add a poster to an existing event, and remove it again with null', async () => {
    const event = await createEvent();

    const added = await updateAsAdmin(event.id, { posterUrl: '/posters/rock-night.webp' });
    expect(added.status).toBe(200);
    expect(added.body.event.posterUrl).toBe('/posters/rock-night.webp');

    const removed = await updateAsAdmin(event.id, { posterUrl: null });
    expect(removed.status).toBe(200);
    expect(removed.body.event.posterUrl).toBeNull();
  });

  it('shows the poster to users in the event list and in search results', async () => {
    await createAsAdmin({ ...validEvent, posterUrl: '/posters/summer-music-fest.webp' });
    const userToken = await registerAndLogin(app);

    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);
    const search = await request(app).get('/api/events/search?name=summer').set('Authorization', `Bearer ${userToken}`);

    expect(list.body.events[0].posterUrl).toBe('/posters/summer-music-fest.webp');
    expect(search.body.events[0].posterUrl).toBe('/posters/summer-music-fest.webp');
  });
});
