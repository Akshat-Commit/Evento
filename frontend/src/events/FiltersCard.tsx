import { useId, useState, type FormEvent } from 'react'
import type { EventFilters } from '../api/events'

/** The filters this card edits; the name comes from the header search and the category from the tiles. */
export type PanelFilters = Pick<EventFilters, 'venue' | 'dateFrom' | 'dateTo' | 'minPrice' | 'maxPrice'>

interface FiltersCardProps {
  /** Filters currently applied (from the address); the panel opens pre-filled when there are any. */
  applied: PanelFilters
  onApply: (filters: PanelFilters) => void
  onClear: () => void
}

type Fields = Record<keyof PanelFilters, string>

const inputClass =
  'h-11 w-full rounded-md border border-pearl-soft bg-pearl-white px-3.5 text-body text-primary transition-colors duration-[120ms] ease-out hover:border-ink-muted/40'
const ghostButtonClass =
  'flex h-11 items-center gap-2 rounded-md border border-pearl-soft bg-pearl-white px-4 text-label font-medium text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft'

const toFields = (applied: PanelFilters): Fields => ({
  venue: applied.venue ?? '',
  dateFrom: applied.dateFrom ?? '',
  dateTo: applied.dateTo ?? '',
  minPrice: applied.minPrice?.toString() ?? '',
  maxPrice: applied.maxPrice?.toString() ?? '',
})

/** Keeps only what was filled in, with prices as numbers. */
function toFilters(fields: Fields): PanelFilters {
  const filters: PanelFilters = {}
  if (fields.venue.trim()) filters.venue = fields.venue.trim()
  if (fields.dateFrom) filters.dateFrom = fields.dateFrom
  if (fields.dateTo) filters.dateTo = fields.dateTo
  if (fields.minPrice !== '') filters.minPrice = Number(fields.minPrice)
  if (fields.maxPrice !== '') filters.maxPrice = Number(fields.maxPrice)
  return filters
}

/** Returns why the filters cannot be applied, or null when they are fine. */
function problemWith(filters: PanelFilters): string | null {
  if (filters.minPrice !== undefined && filters.maxPrice !== undefined && filters.minPrice > filters.maxPrice) {
    return "Min price can't be more than max price"
  }
  if (filters.dateFrom && filters.dateTo && filters.dateFrom > filters.dateTo) {
    return "From date can't be after To date"
  }
  return null
}

/** "Filter events": venue, date range and price range, applied together (DESIGN.md, filters-card). */
export default function FiltersCard({ applied, onApply, onClear }: FiltersCardProps) {
  const activeCount = Object.keys(applied).length
  const [fields, setFields] = useState(() => toFields(applied))
  const [open, setOpen] = useState(activeCount > 0)
  const [problem, setProblem] = useState<string | null>(null)
  const id = useId()
  const panelId = `${id}-panel`

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const filters = toFilters(fields)
    const found = problemWith(filters)
    setProblem(found)
    if (!found) onApply(filters)
  }

  const field = (key: keyof Fields, label: string, type: 'text' | 'date' | 'number') => (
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
        onChange={(event) => setFields((current) => ({ ...current, [key]: event.target.value }))}
        className={inputClass}
      />
    </div>
  )

  return (
    <form
      aria-label="Filter events"
      noValidate
      onSubmit={submit}
      className="flex flex-col gap-md rounded-lg bg-pearl-white p-md shadow-card sm:p-lg"
    >
      <div className="flex items-center justify-between gap-sm">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className={ghostButtonClass}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
            <path d="M2.5 4h11M4.5 8h7M6.5 12h3" strokeLinecap="round" />
          </svg>
          Filters
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className={`size-4 transition-transform duration-[120ms] ${open ? 'rotate-180' : ''}`}>
            <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <p className="text-label text-ink-muted">
          {activeCount > 0 ? `${activeCount} ${activeCount === 1 ? 'filter' : 'filters'} on` : 'Narrow by venue, date or price'}
        </p>
      </div>

      {open && (
        <div id={panelId} className="grid gap-md border-t border-pearl-soft pt-md sm:grid-cols-2 lg:grid-cols-5">
          {field('venue', 'Venue', 'text')}
          {field('dateFrom', 'From date', 'date')}
          {field('dateTo', 'To date', 'date')}
          {field('minPrice', 'Min price (₹)', 'number')}
          {field('maxPrice', 'Max price (₹)', 'number')}
          <div className="flex justify-end gap-sm sm:col-span-2 lg:col-span-5">
            <button type="button" onClick={onClear} className={ghostButtonClass}>
              Clear filters
            </button>
            <button
              type="submit"
              className="h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
            >
              Apply filters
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
