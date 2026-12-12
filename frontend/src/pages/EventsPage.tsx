import { useEffect, useState } from 'react'
import { listUpcomingEvents, type Category, type EventSummary } from '../api/events'
import { useAuth } from '../auth/useAuth'
import CategoryTiles from '../events/CategoryTiles'
import EventCard from '../events/EventCard'
import EventSpotlight from '../events/EventSpotlight'
import { formatCategory } from '../events/format'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

/** The events dashboard: an obsidian spotlight, category tiles, then upcoming events as cards on pearl. */
export default function EventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [category, setCategory] = useState<Category | null>(null)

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

  const events = state.status === 'ready' ? state.events : []
  const shown = category ? events.filter((event) => event.category === category) : events

  return (
    <main>
      <h1 className="sr-only">Upcoming events</h1>
      <EventSpotlight events={events} />

      <div className="mx-auto flex max-w-[1200px] flex-col gap-xl px-md py-xl sm:px-lg">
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

        {state.status === 'ready' && events.length === 0 && (
          <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-xs py-xl text-center">
            <h2 className="text-title font-semibold text-primary">No upcoming events yet</h2>
            <p className="text-body text-ink-muted">New events appear here as soon as they are announced.</p>
          </div>
        )}

        {events.length > 0 && (
          <>
            <CategoryTiles selected={category} onSelect={setCategory} />

            <section aria-labelledby="list-heading" className="flex flex-col gap-md">
              <div className="flex items-baseline justify-between gap-sm">
                <h2 id="list-heading" className="text-headline font-semibold text-primary">
                  {category ? `${formatCategory(category)} events` : 'All upcoming events'}
                </h2>
                <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">
                  {`${shown.length} ${shown.length === 1 ? 'event' : 'events'}`}
                </p>
              </div>

              {shown.length === 0 ? (
                <div className="flex flex-col items-center gap-md rounded-lg bg-pearl-soft p-xl text-center">
                  <p className="text-body text-ink-muted">{`No ${category} events coming up`}</p>
                  <button
                    type="button"
                    onClick={() => setCategory(null)}
                    className="h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
                  >
                    Show all events
                  </button>
                </div>
              ) : (
                <ul aria-label="Events" className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
                  {shown.map((event, index) => (
                    <li key={event.id} className="flex">
                      <EventCard event={event} index={index} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}
