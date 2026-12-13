import { motion } from 'motion/react'
import { useEffect, useId, useRef, useState, type FocusEvent, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { searchEvents, type EventSummary } from '../api/events'
import { useAuth } from '../auth/useAuth'
import { formatEventDate } from '../events/format'
import PixelIcon from '../events/PixelIcon'
import { withParams } from '../events/searchParams'

/** Suggestions start at two letters, wait for a short pause in typing, and show at most this many. */
const MIN_LETTERS = 2
const PAUSE_MS = 250
const MAX_SUGGESTIONS = 6

/**
 * The search box in the obsidian header, on every page. While the user types it suggests matching
 * events (a combobox with a listbox, arrow keys to move, Enter to pick, Escape to close). Picking a
 * suggestion shows that event's results; Enter on the text searches the dashboard by name and keeps
 * the filters already applied there.
 */
export default function HeaderSearch() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onDashboard = pathname === '/events'
  const current = onDashboard ? (params.get('name') ?? '') : ''

  const show = (name: string, keepFilters: boolean) => {
    const next = withParams(keepFilters && onDashboard ? params : new URLSearchParams(), { name })
    const query = next.toString()
    navigate(query ? `/events?${query}` : '/events')
  }

  // Remounting on a new address name keeps the box in step with it (e.g. after Clear filters).
  return <SearchCombobox key={current} initial={current} onSearch={(name) => show(name, true)} onPick={(event) => show(event.name, false)} />
}

interface SearchComboboxProps {
  initial: string
  onSearch: (name: string) => void
  onPick: (event: EventSummary) => void
}

function SearchCombobox({ initial, onSearch, onPick }: SearchComboboxProps) {
  const { session } = useAuth()
  const token = session?.token
  const listId = useId()
  const [text, setText] = useState(initial)
  // Only text the user typed asks for suggestions; the name already in the address does not.
  const [typed, setTyped] = useState('')
  const [results, setResults] = useState<EventSummary[] | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const latest = useRef(0)

  useEffect(() => {
    const name = typed.trim()
    const request = ++latest.current
    if (name.length < MIN_LETTERS || !token) return
    const timer = setTimeout(() => {
      searchEvents(token, { name })
        .then((events) => {
          if (request !== latest.current) return // the user has typed on since; drop the old answer
          setResults(events.slice(0, MAX_SUGGESTIONS))
          setActive(-1)
          setOpen(true)
        })
        .catch(() => {
          if (request === latest.current) setResults(null) // suggestions are a nicety; Enter still searches
        })
    }, PAUSE_MS)
    return () => clearTimeout(timer)
  }, [typed, token])

  const close = () => {
    latest.current += 1 // forget any answer still on its way
    setOpen(false)
    setActive(-1)
  }

  const change = (value: string) => {
    setText(value)
    setTyped(value)
    setActive(-1) // the highlighted suggestion was for the old text; Enter now searches what was typed
    if (value.trim().length < MIN_LETTERS) {
      setResults(null)
      close()
    }
  }

  const pick = (event: EventSummary) => {
    close()
    onPick(event)
  }

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    close()
    onSearch(text.trim())
  }

  const showList = open && results !== null && results.length > 0
  const showEmpty = open && results !== null && results.length === 0

  const keyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && (showList || showEmpty)) {
      event.preventDefault() // a search field would otherwise clear the text too
      close()
    } else if (event.key === 'ArrowDown' && results?.length) {
      event.preventDefault()
      setOpen(true)
      setActive((index) => (index + 1) % results.length)
    } else if (event.key === 'ArrowUp' && showList) {
      event.preventDefault()
      setActive((index) => (index <= 0 ? results.length - 1 : index - 1))
    } else if (event.key === 'Enter' && showList && active >= 0) {
      event.preventDefault()
      pick(results[active])
    }
  }

  // Close when focus leaves the whole search (not when it moves to a suggestion inside it).
  const blur = (event: FocusEvent<HTMLFormElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) close()
  }

  const optionId = (index: number) => `${listId}-option-${index}`

  return (
    <form role="search" aria-label="Site search" onSubmit={submit} onBlur={blur} className="relative w-full">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="pointer-events-none absolute top-[1.375rem] left-3.5 size-4 -translate-y-1/2 text-pearl-muted"
      >
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="name"
        role="combobox"
        aria-label="Search events"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        placeholder="Search events…"
        value={text}
        onChange={(event) => change(event.target.value)}
        onKeyDown={keyDown}
        onFocus={() => results && setOpen(true)}
        className="focus-on-dark h-11 w-full rounded-full border border-obsidian-line bg-obsidian-raised pr-12 pl-10 text-body text-pearl transition-colors duration-[120ms] ease-out placeholder:text-pearl-muted hover:border-pearl-muted/50"
      />
      <button
        type="submit"
        aria-label="Search"
        className="focus-on-dark group absolute top-0 right-0 grid size-11 place-items-center rounded-full"
      >
        {/* A 36px circle inside a 44px touch target. */}
        <span className="grid size-9 place-items-center rounded-full bg-pearl text-primary transition-colors duration-[120ms] ease-out group-hover:bg-pearl-soft">
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4">
            <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>

      {(showList || showEmpty) && (
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.2, 0, 0, 1] }}
          className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-lg bg-pearl-white text-primary shadow-card"
        >
          {showEmpty ? (
            <p role="status" className="p-md text-label text-ink-muted">{`No events match “${typed.trim()}”`}</p>
          ) : (
            <>
              <ul id={listId} role="listbox" aria-label="Suggested events" className="max-h-[22rem] overflow-y-auto p-xs">
                {results!.map((event, index) => (
                  <li
                    key={event.id}
                    id={optionId(index)}
                    role="option"
                    aria-selected={index === active}
                    // Keep focus in the box so the list does not close before the click lands.
                    onMouseDown={(mouse) => mouse.preventDefault()}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => pick(event)}
                    className={`flex cursor-pointer items-center gap-md rounded-md p-sm transition-colors duration-[120ms] ease-out ${
                      index === active ? 'bg-pearl-soft' : ''
                    }`}
                  >
                    <SuggestionThumb event={event} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-label font-medium text-primary">{event.name}</span>
                      <span className="truncate text-caption text-ink-muted">{`${formatEventDate(event.date)} · ${event.venue}`}</span>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="submit"
                onMouseDown={(mouse) => mouse.preventDefault()}
                className="flex h-11 w-full items-center justify-center gap-1 border-t border-pearl-soft text-label font-medium text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft"
              >
                {`View all results for “${text.trim()}”`}
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-3.5">
                  <path d="m6 3.5 4.5 4.5L6 12.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          )}
        </motion.div>
      )}
    </form>
  )
}

/** A 40px square: the poster when there is one, otherwise the category's pixel icon on obsidian. */
function SuggestionThumb({ event }: { event: EventSummary }) {
  if (event.posterUrl) {
    return <img src={event.posterUrl} alt="" loading="lazy" className="size-10 shrink-0 rounded-sm object-cover object-top" />
  }
  return (
    <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-sm bg-primary">
      <PixelIcon category={event.category} className="size-6" />
    </span>
  )
}
