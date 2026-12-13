// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect,
// and resets the page and saved session after each test so tests stay independent.
import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'

/**
 * jsdom has no IntersectionObserver, which motion's scroll reveal (whileInView) needs.
 * This stand-in never fires, so revealed content simply stays in the DOM as rendered.
 */
class IntersectionObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return []
  }
}
vi.stubGlobal('IntersectionObserver', IntersectionObserverStub)

/** findBy* and waitFor give up after 3s rather than 1s, so a busy machine (or CI runner) does not fail a correct test. */
configure({ asyncUtilTimeout: 3000 })

/**
 * Every test runs at this moment, so "has this event started?" gets the same answer on any day.
 * Fixture dates are written relative to it: after it means upcoming, before it means started.
 * Only Date is faked; timers stay real, so user-event and findBy* keep working.
 */
export const TEST_NOW = new Date('2026-12-01T09:00:00.000Z')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(TEST_NOW)
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.useRealTimers()
})
