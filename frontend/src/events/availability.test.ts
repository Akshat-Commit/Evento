import { describe, expect, it } from 'vitest'
import type { EventSummary } from '../api/events'
import { LIVE_FOR_MS as SERVER_LIVE_FOR_MS } from '../../../backend/src/shared/domain'
import { isLive, LIVE_FOR_MS, unavailableReason } from './availability'

const startsAt = Date.parse('2027-05-24T10:30:00.000Z')
const HOUR = 60 * 60 * 1000
const show: EventSummary = {
  id: 1,
  code: 'FEST-2027',
  name: 'Summer Music Fest',
  venue: 'Indore, MP',
  category: 'concert',
  date: new Date(startsAt).toISOString(),
  ticketPrice: 1499,
  seatsAvailable: 500,
}

describe('availability: the edges of a live show', () => {
  it('uses the same 3-hour live window as the server', () => {
    expect(LIVE_FOR_MS).toBe(3 * HOUR)
    expect(LIVE_FOR_MS).toBe(SERVER_LIVE_FOR_MS)
  })

  it('can still be booked one millisecond before it starts', () => {
    expect(isLive(show.date, startsAt - 1)).toBe(false)
    expect(unavailableReason(show, startsAt - 1)).toBeNull()
  })

  it('is live, with booking closed, from the very moment it starts', () => {
    expect(isLive(show.date, startsAt)).toBe(true)
    expect(unavailableReason(show, startsAt)).toBe('Booking closed')
  })

  it('is still live one millisecond before its 3 hours are up', () => {
    expect(isLive(show.date, startsAt + 3 * HOUR - 1)).toBe(true)
  })

  it('is over (Started, no longer live) once its 3 hours are up', () => {
    expect(isLive(show.date, startsAt + 3 * HOUR)).toBe(false)
    expect(unavailableReason(show, startsAt + 3 * HOUR)).toBe('Started')
  })
})
