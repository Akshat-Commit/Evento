import { afterEach, describe, expect, it, vi } from 'vitest'
import { bookTickets, cancelBooking, listMyBookings } from './bookings'

describe('bookTickets', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the number of tickets to the event, with the login token, and returns the booking', async () => {
    const booking = { id: 9, eventId: 4, tickets: 2, totalPrice: 2998, status: 'CONFIRMED' }
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ booking }), { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await bookTickets('user-token', 4, 2)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/events/4/book')
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body as string)).toEqual({ tickets: 2 })
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer user-token')
    expect(result).toEqual(booking)
  })
})

describe('listMyBookings', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("asks for the logged-in user's bookings with the login token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ bookings: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    expect(await listMyBookings('user-token')).toEqual([])

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/bookings/me')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer user-token')
  })
})

describe('cancelBooking', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the cancel to that booking, with the login token, and returns the updated booking', async () => {
    const booking = { id: 9, eventId: 4, tickets: 2, totalPrice: 300, status: 'CANCELLED' }
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ booking }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    const result = await cancelBooking('user-token', 9)

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/bookings/9/cancel')
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer user-token')
    expect(result).toEqual(booking)
  })
})
