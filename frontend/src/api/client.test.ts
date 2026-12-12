import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest } from './client'

/** Makes fetch answer with the given status and JSON body. */
function respondWith(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('apiRequest', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends JSON to /api and returns the JSON body of a successful response', async () => {
    const fetchMock = respondWith(200, { status: 'ok' })

    const result = await apiRequest('/health', { method: 'POST', body: { ping: true } })

    expect(result).toEqual({ status: 'ok' })
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/health',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ ping: true }) }),
    )
  })

  it("throws an ApiError carrying the server's error message and status", async () => {
    respondWith(409, { error: 'Email is already registered' })

    const request = apiRequest('/auth/register', { method: 'POST', body: {} })

    await expect(request).rejects.toEqual(new ApiError('Email is already registered', 409))
  })

  it('turns a network failure into a friendly message', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    await expect(apiRequest('/health')).rejects.toThrow(
      'Cannot reach the server. Check your connection and try again.',
    )
  })
})
