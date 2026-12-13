import { useEffect, useState } from 'react'

/** How often the clock moves on: often enough for "started" and "Live now" to turn within a minute. */
const TICK_MS = 60_000

/**
 * The current time in milliseconds, updated every minute. Use it where the screen depends on whether an
 * event has started, so a page left open does not keep offering Book or Cancel after the start.
 */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), TICK_MS)
    return () => window.clearInterval(timer)
  }, [])
  return now
}
