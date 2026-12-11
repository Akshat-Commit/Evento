import { testDb } from './db';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/** A date n days in the future. */
export const daysFromNow = (n: number): Date => new Date(Date.now() + n * DAY_MS);

/** A date n hours in the past. */
export const hoursAgo = (n: number): Date => new Date(Date.now() - n * HOUR_MS);

let codeCounter = 0;

/** Puts an event straight into the test database. Any field can be overridden. */
export function createEvent(
  overrides: Partial<{
    code: string;
    name: string;
    venue: string;
    category: string;
    date: Date;
    ticketPrice: number;
    seatsAvailable: number;
  }> = {},
) {
  codeCounter += 1;
  return testDb.event.create({
    data: {
      code: `EVT-${codeCounter}`,
      name: 'Test Event',
      venue: 'Test Venue',
      category: 'concert',
      date: daysFromNow(7),
      ticketPrice: 100,
      seatsAvailable: 50,
      ...overrides,
    },
  });
}
