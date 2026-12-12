// The dashboard's filters live in the address (/events?name=jazz&minPrice=100), so a search
// survives reloads, can be shared as a link, and the Back button returns to the previous one.
import type { Category, EventFilters } from '../api/events'

const CATEGORIES: readonly Category[] = ['concert', 'conference', 'sports', 'theatre']
const TEXT_KEYS = ['name', 'venue', 'dateFrom', 'dateTo'] as const
const PRICE_KEYS = ['minPrice', 'maxPrice'] as const

/** Reads the filters from the address, always in the same key order; unreadable values are ignored. */
export function filtersFromParams(params: URLSearchParams): EventFilters {
  const filters: EventFilters = {}
  for (const key of TEXT_KEYS) {
    const value = params.get(key)?.trim()
    if (value) filters[key] = value
  }
  for (const key of PRICE_KEYS) {
    const raw = params.get(key)
    const value = raw === null || raw.trim() === '' ? NaN : Number(raw)
    if (Number.isFinite(value)) filters[key] = value
  }
  const category = params.get('category')
  if (CATEGORIES.includes(category as Category)) filters.category = category as Category
  return filters
}

/** A copy of `params` with each given key set, or removed when its value is empty. */
export function withParams(params: URLSearchParams, changes: Partial<Record<keyof EventFilters, string | number | undefined | null>>) {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(changes)) {
    if (value === undefined || value === null || value === '') next.delete(key)
    else next.set(key, String(value))
  }
  return next
}
