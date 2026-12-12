import { useId, useState, type FormEvent } from 'react'
import type { EventFilters } from '../api/events'

/** The filters a person can type; the category comes from the tiles. */
export type SearchQuery = Omit<EventFilters, 'category'>

interface SearchBarProps {
  onSearch: (query: SearchQuery) => void
  onClear: () => void
}

const inputClass =
  'h-11 w-full rounded-md border border-pearl-soft bg-pearl-white px-3.5 text-body text-primary transition-colors duration-[120ms] ease-out hover:border-ink-muted/40'
const ghostButtonClass =
  'flex h-11 items-center gap-2 rounded-md border border-pearl-soft bg-pearl-white px-4 text-label font-medium text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft'

/** Keeps only what was filled in, with prices as numbers. */
function toQuery(fields: Record<keyof SearchQuery, string>): SearchQuery {
  const query: SearchQuery = {}
  if (fields.name.trim()) query.name = fields.name.trim()
  if (fields.venue.trim()) query.venue = fields.venue.trim()
  if (fields.dateFrom) query.dateFrom = fields.dateFrom
  if (fields.dateTo) query.dateTo = fields.dateTo
  if (fields.minPrice !== '') query.minPrice = Number(fields.minPrice)
  if (fields.maxPrice !== '') query.maxPrice = Number(fields.maxPrice)
  return query
}

/** Returns why the query cannot be searched, or null when it is fine. */
function problemWith(query: SearchQuery): string | null {
  if (query.minPrice !== undefined && query.maxPrice !== undefined && query.minPrice > query.maxPrice) {
    return "Min price can't be more than max price"
  }
  if (query.dateFrom && query.dateTo && query.dateFrom > query.dateTo) {
    return "From date can't be after To date"
  }
  return null
}

const EMPTY = { name: '', venue: '', dateFrom: '', dateTo: '', minPrice: '', maxPrice: '' }

/** "Find events": a search box, a Filters panel (venue, dates, prices) and a Search button (DESIGN.md, search-bar). */
export default function SearchBar({ onSearch, onClear }: SearchBarProps) {
  const [fields, setFields] = useState(EMPTY)
  const [open, setOpen] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const id = useId()
  const panelId = `${id}-filters`
  const set = (key: keyof typeof EMPTY) => (value: string) => setFields((current) => ({ ...current, [key]: value }))

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const query = toQuery(fields)
    const found = problemWith(query)
    setProblem(found)
    if (!found) onSearch(query)
  }

  const clear = () => {
    setFields(EMPTY)
    setProblem(null)
    onClear()
  }

  const field = (key: keyof typeof EMPTY, label: string, type: 'text' | 'date' | 'number') => (
    <div className="flex flex-col gap-xs">
      <label htmlFor={`${id}-${key}`} className="text-label font-medium text-primary">
        {label}
      </label>
      <input
        id={`${id}-${key}`}
        type={type}
        min={type === 'number' ? 0 : undefined}
        inputMode={type === 'number' ? 'decimal' : undefined}
        value={fields[key]}
        onChange={(event) => set(key)(event.target.value)}
        className={inputClass}
      />
    </div>
  )

  return (
    <form
      role="search"
      aria-label="Find events"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-md rounded-lg bg-pearl-white p-md shadow-card sm:p-lg"
    >
      <div className="flex flex-col gap-sm sm:flex-row">
        <div className="relative flex-1">
          <label htmlFor={`${id}-name`} className="sr-only">
            Search events
          </label>
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-muted"
          >
            <circle cx="7" cy="7" r="4.5" />
            <path d="m10.5 10.5 3 3" strokeLinecap="round" />
          </svg>
          <input
            id={`${id}-name`}
            type="search"
            placeholder="Search events by name"
            value={fields.name}
            onChange={(event) => set('name')(event.target.value)}
            className={`${inputClass} pl-10`}
          />
        </div>
        <div className="flex gap-sm">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((value) => !value)}
            className={`${ghostButtonClass} flex-1 justify-center sm:flex-none`}
          >
            Filters
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={`size-4 transition-transform duration-[120ms] ${open ? 'rotate-180' : ''}`}>
              <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            type="submit"
            className="h-11 flex-1 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover sm:flex-none"
          >
            Search
          </button>
        </div>
      </div>

      {open && (
        <div id={panelId} className="grid gap-md border-t border-pearl-soft pt-md sm:grid-cols-2 lg:grid-cols-5">
          {field('venue', 'Venue', 'text')}
          {field('dateFrom', 'From date', 'date')}
          {field('dateTo', 'To date', 'date')}
          {field('minPrice', 'Min price (₹)', 'number')}
          {field('maxPrice', 'Max price (₹)', 'number')}
          <div className="flex justify-end sm:col-span-2 lg:col-span-5">
            <button type="button" onClick={clear} className={ghostButtonClass}>
              Clear filters
            </button>
          </div>
        </div>
      )}

      {problem && (
        <p role="alert" className="text-label text-danger">
          {problem}
        </p>
      )}
    </form>
  )
}
