import type { FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { withParams } from '../events/searchParams'

/**
 * The search box in the obsidian header, on every page. Searching opens the dashboard with the
 * name in the address; filters already applied on the dashboard are kept.
 */
export default function HeaderSearch() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onDashboard = pathname === '/events'
  const current = onDashboard ? (params.get('name') ?? '') : ''

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name') ?? '').trim()
    const next = withParams(onDashboard ? params : new URLSearchParams(), { name })
    const query = next.toString()
    navigate(query ? `/events?${query}` : '/events')
  }

  return (
    // Remounting on a new address name keeps the box in step with it (e.g. after Clear filters).
    <form key={current} role="search" aria-label="Site search" onSubmit={submit} className="relative w-full">
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-pearl-muted"
      >
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="name"
        aria-label="Search events"
        placeholder="Search events…"
        defaultValue={current}
        className="focus-on-dark h-11 w-full rounded-full border border-obsidian-line bg-obsidian-raised pr-12 pl-10 text-body text-pearl transition-colors duration-[120ms] ease-out placeholder:text-pearl-muted hover:border-pearl-muted/50"
      />
      <button
        type="submit"
        aria-label="Search"
        className="focus-on-dark group absolute top-1/2 right-0 grid size-11 -translate-y-1/2 place-items-center rounded-full"
      >
        {/* A 36px circle inside a 44px touch target. */}
        <span className="grid size-9 place-items-center rounded-full bg-pearl text-primary transition-colors duration-[120ms] ease-out group-hover:bg-pearl-soft">
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4">
            <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
      </button>
    </form>
  )
}
