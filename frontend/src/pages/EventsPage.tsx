import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { listUpcomingEvents, searchEvents, type Category, type EventFilters, type EventSummary } from '../api/events'
import { useAuth } from '../auth/useAuth'
import BookingDialog from '../events/BookingDialog'
import CategoryTiles from '../events/CategoryTiles'
import EventCard from '../events/EventCard'
import EventSpotlight from '../events/EventSpotlight'
import FiltersCard, { type PanelFilters } from '../events/FiltersCard'
import { formatCategory } from '../events/format'
import { filtersFromParams, withParams } from '../events/searchParams'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)

const primaryButtonClass =
  'h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover'

const PANEL_KEYS = ['venue', 'dateFrom', 'dateTo', 'minPrice', 'maxPrice'] as const

/**
 * The events dashboard: an obsidian spotlight, category tiles and the Filters card, then the events
 * as cards on pearl. The filters live in the address (header search, tiles and card all write there):
 * with none it lists every upcoming event, with any it shows the server's search results.
 */
export default function EventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [params, setParams] = useSearchParams()
  const [upcoming, setUpcoming] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [results, setResults] = useState<{ key: string; state: LoadState } | null>(null)
  /** Bumped after a booking so both the list and any search fetch the new seat counts. */
  const [refresh, setRefresh] = useState(0)
  const [booking, setBooking] = useState<EventSummary | null>(null)
  /** The Book button that opened the dialog; focus goes back to it when the dialog closes. */
  const opener = useRef<HTMLElement | null>(null)

  const filters = filtersFromParams(params)
  /** Same filters, same key: the effect below re-runs only when the search really changes. */
  const searchKey = JSON.stringify(filters)
  const filtering = Object.keys(filters).length > 0
  const category = filters.category ?? null
  const searchingText = Object.keys(filters).some((key) => key !== 'category')
  const panel: PanelFilters = Object.fromEntries(PANEL_KEYS.filter((key) => key in filters).map((key) => [key, filters[key]]))

  // Fetch upcoming events on arrival and again on each retry; a reply after leaving the page is ignored.
  useEffect(() => {
    let current = true
    listUpcomingEvents(token).then(
      (events) => current && setUpcoming({ status: 'ready', events }),
      (error: unknown) => current && setUpcoming({ status: 'error', message: messageOf(error, 'Could not load events.') }),
    )
    return () => {
      current = false
    }
  }, [token, attempt, refresh])

  // Search whenever the address carries filters. Replies are stored with their key, so an older,
  // slower reply is never shown for a newer search.
  useEffect(() => {
    if (searchKey === '{}') return
    let current = true
    searchEvents(token, JSON.parse(searchKey) as EventFilters).then(
      (events) => current && setResults({ key: searchKey, state: { status: 'ready', events } }),
      (error: unknown) =>
        current && setResults({ key: searchKey, state: { status: 'error', message: messageOf(error, 'Search failed.') } }),
    )
    return () => {
      current = false
    }
  }, [token, searchKey, refresh])

  const retry = () => {
    setUpcoming({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const chooseCategory = (next: Category | null) => setParams(withParams(params, { category: next }))
  const applyPanel = (next: PanelFilters) =>
    setParams(withParams(params, Object.fromEntries(PANEL_KEYS.map((key) => [key, next[key]]))))
  const clearAll = () => setParams(new URLSearchParams())

  const openBooking = (event: EventSummary) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setBooking(event)
  }
  const closeBooking = () => {
    setBooking(null)
    opener.current?.focus()
  }

  const events = upcoming.status === 'ready' ? upcoming.events : []
  const list: LoadState = !filtering
    ? upcoming
    : results?.key === searchKey
      ? results.state
      : { status: 'loading' }
  const heading = searchingText ? 'Search results' : category ? `${formatCategory(category)} events` : 'All upcoming events'

  return (
    <main>
      <h1 className="sr-only">Upcoming events</h1>
      <EventSpotlight events={events} onBook={openBooking} />

      <div className="mx-auto flex max-w-[1200px] flex-col gap-xl px-md py-xl sm:px-lg">
        {upcoming.status === 'loading' && (
          <p role="status" className="py-xl text-center text-body text-ink-muted">
            Loading events…
          </p>
        )}

        {upcoming.status === 'error' && (
          <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md rounded-lg bg-danger-soft p-lg text-center">
            <p role="alert" className="text-body text-danger">
              {upcoming.message}
            </p>
            <button type="button" onClick={retry} className={primaryButtonClass}>
              Try again
            </button>
          </div>
        )}

        {upcoming.status === 'ready' && events.length === 0 && (
          <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-xs py-xl text-center">
            <h2 className="text-title font-semibold text-primary">No upcoming events yet</h2>
            <p className="text-body text-ink-muted">New events appear here as soon as they are announced.</p>
          </div>
        )}

        {events.length > 0 && (
          <>
            <CategoryTiles selected={category} onSelect={chooseCategory} />
            {/* Remounts with the address's values whenever they change (e.g. after Clear filters). */}
            <FiltersCard key={JSON.stringify(panel)} applied={panel} onApply={applyPanel} onClear={clearAll} />

            <section aria-labelledby="list-heading" className="flex flex-col gap-md">
              <div className="flex items-baseline justify-between gap-sm">
                <h2 id="list-heading" className="text-headline font-semibold text-primary">
                  {heading}
                </h2>
                {list.status === 'ready' && (
                  <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">
                    {`${list.events.length} ${list.events.length === 1 ? 'event' : 'events'}`}
                  </p>
                )}
              </div>

              {list.status === 'loading' && (
                <p role="status" className="py-lg text-center text-body text-ink-muted">
                  Searching…
                </p>
              )}

              {list.status === 'error' && (
                <p role="alert" className="rounded-lg bg-danger-soft p-lg text-center text-body text-danger">
                  {list.message}
                </p>
              )}

              {list.status === 'ready' && list.events.length === 0 && (
                <div className="flex flex-col items-center gap-md rounded-lg bg-pearl-soft p-xl text-center">
                  <p className="text-body text-ink-muted">
                    {searchingText ? 'No events match your search' : `No ${category} events coming up`}
                  </p>
                  <button type="button" onClick={clearAll} className={primaryButtonClass}>
                    {searchingText ? 'Clear filters' : 'Show all events'}
                  </button>
                </div>
              )}

              {list.status === 'ready' && list.events.length > 0 && (
                <ul aria-label="Events" className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
                  {list.events.map((event, index) => (
                    <li key={event.id} className="flex">
                      <EventCard event={event} index={index} onBook={openBooking} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>

      {booking && (
        <BookingDialog
          event={booking}
          token={token}
          onBooked={() => setRefresh((n) => n + 1)}
          onClose={closeBooking}
        />
      )}
    </main>
  )
}
