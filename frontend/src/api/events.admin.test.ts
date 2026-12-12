import { afterEach, describe, expect, it, vi } from 'vitest'
import { createEvent } from './events'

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
