import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TEST_NOW } from '../test/setup'
import { useNow } from './useNow'

describe('useNow', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('gives the current time and moves on every minute, so "started" and "Live now" stay true on an open page', () => {
    vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
    vi.setSystemTime(TEST_NOW)
    const { result } = renderHook(() => useNow())
    expect(result.current).toBe(TEST_NOW.getTime())

    act(() => vi.advanceTimersByTime(60_000))

    expect(result.current).toBe(TEST_NOW.getTime() + 60_000)
  })
})
