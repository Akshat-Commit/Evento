import { afterEach, describe, expect, it, vi } from 'vitest'
import { searchEvents } from './events'

describe('searchEvents', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends only the filled-in filters as query parameters, with the login token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ events: [] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await searchEvents('user-token', { name: 'jazz', venue: '', minPrice: 100 })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/events/search?name=jazz&minPrice=100')
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer user-token')
  })
})
