import { useEffect, useState } from 'react'
import { listUpcomingEvents, type EventSummary } from '../api/events'
import { useAuth } from '../auth/useAuth'
import PixelGrid from '../components/PixelGrid'
import EventCard from '../events/EventCard'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

/** The events dashboard: an obsidian hero band, then upcoming events as cards on pearl. */
export default function EventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  // Fetch on arrival and again on each retry; a reply that arrives after leaving the page is ignored.
  useEffect(() => {
    let current = true
    listUpcomingEvents(token).then(
      (events) => current && setState({ status: 'ready', events }),
      (error: unknown) =>
        current &&
        setState({ status: 'error', message: error instanceof Error ? error.message : 'Could not load events.' }),
    )
    return () => {
      current = false
    }
  }, [token, attempt])

  const retry = () => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const count = state.status === 'ready' ? state.events.length : null

  return (
    <main>
      <section className="bg-obsidian-texture relative overflow-hidden text-pearl">
        <PixelGrid />
        <div className="relative mx-auto flex max-w-[1200px] flex-col items-center gap-sm px-md py-xl text-center sm:px-lg sm:py-16">
          <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-pearl-muted">
            {count === null ? 'Upcoming' : `Upcoming · ${count} ${count === 1 ? 'event' : 'events'}`}
          </p>
          <h1 className="font-display text-display leading-[1.1] tracking-[-0.02em]">Upcoming events</h1>
          <p className="max-w-[32rem] text-body text-pearl-muted">
            Concerts, conferences, matches and plays. Pick a date and book your seats.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-[1200px] px-md py-xl sm:px-lg">
        {state.status === 'loading' && (
          <p role="status" className="py-xl text-center text-body text-ink-muted">
            Loading events…
          </p>
        )}

        {state.status === 'error' && (
          <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md rounded-lg bg-danger-soft p-lg text-center">
            <p role="alert" className="text-body text-danger">
              {state.message}
            </p>
            <button
              type="button"
              onClick={retry}
              className="h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
            >
              Try again
            </button>
          </div>
        )}

        {state.status === 'ready' && state.events.length === 0 && (
          <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-xs py-xl text-center">
            <h2 className="text-title font-semibold text-primary">No upcoming events yet</h2>
            <p className="text-body text-ink-muted">New events appear here as soon as they are announced.</p>
          </div>
        )}

        {state.status === 'ready' && state.events.length > 0 && (
          <>
            <h2 className="sr-only">Event list</h2>
            <ul className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
              {state.events.map((event, index) => (
                <li key={event.id} className="flex">
                  <EventCard event={event} index={index} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </main>
  )
}
