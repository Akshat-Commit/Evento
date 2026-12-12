import { useEffect, useRef, useState } from 'react'
import { listUpcomingEvents, searchEvents, type Category, type EventSummary } from '../api/events'
import { useAuth } from '../auth/useAuth'
import CategoryTiles from '../events/CategoryTiles'
import EventCard from '../events/EventCard'
import EventSpotlight from '../events/EventSpotlight'
import { formatCategory } from '../events/format'
import SearchBar, { type SearchQuery } from '../events/SearchBar'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)

const primaryButtonClass =
  'h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover'

/**
 * The events dashboard: an obsidian spotlight, category tiles and the Find events bar, then the
 * events as cards on pearl. With no filters it lists every upcoming event; any filter (a tile
 * or the search bar) switches the list to the server's search results.
 */
export default function EventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [upcoming, setUpcoming] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)

  const [query, setQuery] = useState<SearchQuery>({})
  const [category, setCategory] = useState<Category | null>(null)
  const [results, setResults] = useState<LoadState | null>(null)
  const [searchBarKey, setSearchBarKey] = useState(0)
  const latestSearch = useRef(0)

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
  }, [token, attempt])

  const retry = () => {
    setUpcoming({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  /** Applies new filters. Only the newest search's reply is shown, so a slow older one cannot win. */
  const applyFilters = (nextQuery: SearchQuery, nextCategory: Category | null) => {
    setQuery(nextQuery)
    setCategory(nextCategory)
    const request = ++latestSearch.current
    if (Object.keys(nextQuery).length === 0 && !nextCategory) {
      setResults(null)
      return
    }
    setResults({ status: 'loading' })
    searchEvents(token, nextCategory ? { ...nextQuery, category: nextCategory } : nextQuery).then(
      (events) => request === latestSearch.current && setResults({ status: 'ready', events }),
      (error: unknown) =>
        request === latestSearch.current && setResults({ status: 'error', message: messageOf(error, 'Search failed.') }),
    )
  }

  const clearAll = () => {
    setSearchBarKey((n) => n + 1) // remounts the search bar with empty fields
    applyFilters({}, null)
  }

  const events = upcoming.status === 'ready' ? upcoming.events : []
  const searchingText = Object.keys(query).length > 0
  const list: LoadState = results ?? upcoming
  const heading = searchingText ? 'Search results' : category ? `${formatCategory(category)} events` : 'All upcoming events'

  return (
    <main>
      <h1 className="sr-only">Upcoming events</h1>
      <EventSpotlight events={events} />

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
            <CategoryTiles selected={category} onSelect={(next) => applyFilters(query, next)} />
            <SearchBar key={searchBarKey} onSearch={(next) => applyFilters(next, category)} onClear={clearAll} />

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
