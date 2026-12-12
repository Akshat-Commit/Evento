import { afterEach, describe, expect, it, vi } from 'vitest'
import { addSeats, createEvent, updateEvent } from './events'

describe('createEvent', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the new event with the admin token and returns the saved event', async () => {
    const input = {
      code: 'FEST-2028',
      name: 'Winter Fest',
      venue: 'Indore, MP',
      category: 'concert' as const,
      date: '2028-01-10T13:30:00.000Z',
      ticketPrice: 799,
      seatsAvailable: 200,
    }
    const saved = { id: 12, ...input, posterUrl: null }
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ event: saved }), { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await createEvent('admin-token', input)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/events')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual(input)
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer admin-token')
    expect(result).toEqual(saved)
  })
})

const saved = {
  id: 2,
  code: 'DEMO-2',
  name: 'Winter Gala',
  venue: 'Town Hall',
  category: 'theatre',
  date: '2027-04-01T18:00:00.000Z',
  ticketPrice: 200,
  seatsAvailable: 24,
  posterUrl: null,
}

describe('updateEvent', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('puts only the changed fields to that event, with the admin token, and returns the saved event', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ event: saved }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await updateEvent('admin-token', 2, { name: 'Winter Gala', ticketPrice: 200 })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/events/2')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ name: 'Winter Gala', ticketPrice: 200 })
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer admin-token')
    expect(result).toEqual(saved)
  })
})

describe('addSeats', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the number of seats to add for that event, with the admin token, and returns the event', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ event: saved }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await addSeats('admin-token', 2, 10)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/events/2/add-seats')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ seats: 10 })
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer admin-token')
    expect(result).toEqual(saved)
  })
})
