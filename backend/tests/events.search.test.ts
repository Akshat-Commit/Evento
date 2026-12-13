import request from 'supertest';
import { createApp } from '../src/app';
import { registerAndLogin } from './helpers/auth';
import { resetDatabase, testDb } from './helpers/db';
import { createEvent, daysFromNow, hoursAgo } from './helpers/events';

/** The calendar day (YYYY-MM-DD, UTC) n days from now, as a date picker would send it. */
const dayFromNow = (n: number): string => daysFromNow(n).toISOString().slice(0, 10);

describe('GET /api/events/search', () => {
  const app = createApp();
  let userToken: string;

  beforeEach(async () => {
    await resetDatabase();
    userToken = await registerAndLogin(app);

    await createEvent({ name: 'Rock Night', venue: 'City Arena', category: 'concert', date: daysFromNow(2), ticketPrice: 250 });
    await createEvent({ name: 'Jazz Evening', venue: 'Blue Room', category: 'concert', date: daysFromNow(5), ticketPrice: 500 });
    await createEvent({ name: 'Tech Summit', venue: 'Expo Arena', category: 'conference', date: daysFromNow(10), ticketPrice: 100 });
    await createEvent({ name: 'Football Final', venue: 'National Stadium', category: 'sports', date: daysFromNow(20), ticketPrice: 800 });
    await createEvent({ name: 'Rock Classics', venue: 'Old Arena', category: 'concert', date: hoursAgo(4), ticketPrice: 250 });
  });

  afterAll(async () => {
    await testDb.$disconnect();
  });

  /** Searches as a logged-in user and returns the response. */
  const search = (query: string) =>
    request(app).get(`/api/events/search?${query}`).set('Authorization', `Bearer ${userToken}`);

  /** Searches and returns just the names of the events found, in order. */
  const namesFound = async (query: string): Promise<string[]> => {
    const response = await search(query);
    expect(response.status).toBe(200);
    return response.body.events.map((e: { name: string }) => e.name);
  };

  it('finds events whose name contains the text, ignoring case', async () => {
    expect(await namesFound('name=ROCK')).toEqual(['Rock Night']);
  });

  it('finds events whose venue contains the text, ignoring case', async () => {
    expect(await namesFound('venue=arena')).toEqual(['Rock Night', 'Tech Summit']);
  });

  it('finds only events in the given category', async () => {
    expect(await namesFound('category=conference')).toEqual(['Tech Summit']);
  });

  it('finds events between dateFrom and dateTo, including both end days', async () => {
    expect(await namesFound(`dateFrom=${dayFromNow(5)}&dateTo=${dayFromNow(10)}`)).toEqual([
      'Jazz Evening',
      'Tech Summit',
    ]);
  });

  it('finds events between minPrice and maxPrice, including both end prices', async () => {
    expect(await namesFound('minPrice=100&maxPrice=500')).toEqual([
      'Rock Night',
      'Jazz Evening',
      'Tech Summit',
    ]);
  });

  it('combines several filters so events must match all of them', async () => {
    expect(await namesFound('category=concert&maxPrice=300')).toEqual(['Rock Night']);
  });

  it('returns all upcoming events, soonest first, when no filters are given', async () => {
    expect(await namesFound('')).toEqual(['Rock Night', 'Jazz Evening', 'Tech Summit', 'Football Final']);
  });

  it('never returns events that are over (started more than 3 hours ago)', async () => {
    expect(await namesFound('name=classics')).toEqual([]);
  });

  it('finds a show that is live (started under 3 hours ago)', async () => {
    await createEvent({ name: 'Rock Matinee', venue: 'Old Arena', category: 'concert', date: hoursAgo(1), ticketPrice: 250 });

    expect(await namesFound('name=rock')).toEqual(['Rock Matinee', 'Rock Night']);
  });

  it.each([
    ['category=party', 'Category must be one of concert, conference, sports, theatre'],
    ['minPrice=abc', 'minPrice must be a number of 0 or more'],
    ['maxPrice=-5', 'maxPrice must be a number of 0 or more'],
    ['dateFrom=nope', 'dateFrom is not a valid date'],
    ['dateTo=nope', 'dateTo is not a valid date'],
    ['maxPrice=abc', 'maxPrice must be a number of 0 or more'],
    ['minPrice=600&maxPrice=100', 'minPrice cannot be more than maxPrice'],
    [`dateFrom=${dayFromNow(10)}&dateTo=${dayFromNow(5)}`, 'dateFrom cannot be after dateTo'],
  ])('rejects the invalid filter %p with 400', async (query, message) => {
    const response = await search(query);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error: message });
  });

  it('rejects a search without a token with 401', async () => {
    const response = await request(app).get('/api/events/search?name=rock');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Authentication required' });
  });
});
