import { Link } from 'react-router'
import type { Category } from '../api/events'
import logoPearl from '../assets/evento-logo-pearl.webp'
import { useAuth } from '../auth/useAuth'
import AnimatedGridPattern from './AnimatedGridPattern'
import { formatCategory } from '../events/format'

const CATEGORIES: readonly Category[] = ['concert', 'conference', 'sports', 'theatre']

const linkClass =
  'focus-on-dark rounded-sm text-label text-pearl-muted transition-colors duration-[120ms] ease-out hover:text-pearl'

/** A column heading: a small pearl label block, like a ticket tag. */
function ColumnTitle({ children }: { children: string }) {
  return (
    <h2 className="font-eyebrow rounded-sm bg-pearl px-sm py-xs text-eyebrow uppercase tracking-[0.14em] text-primary">
      {children}
    </h2>
  )
}

/**
 * The obsidian footer under every logged-in page (DESIGN.md, footer): link columns with pearl tag
 * headings, a tagline row, the Evento wordmark across the full width, and a small closing line.
 */
export default function AppFooter() {
  const { session, logout } = useAuth()
  const isAdmin = session?.user.role === 'ADMIN'

  return (
    <footer className="bg-obsidian-texture relative isolate overflow-hidden text-pearl">
      {/* The login panel's background: lustre grid cells lighting up, fading out towards the edges. */}
      <AnimatedGridPattern
        numSquares={30}
        maxOpacity={0.25}
        duration={3}
        repeatDelay={1}
        className="-z-10 inset-x-0 inset-y-[-30%] h-[160%] skew-y-12 [mask-image:radial-gradient(ellipse_at_center,white,transparent_75%)]"
      />
      <div className="mx-auto flex max-w-[1200px] flex-col gap-xl px-md pt-2xl pb-lg sm:px-lg">
        <div className="grid grid-cols-2 gap-lg md:grid-cols-4">
          <nav aria-label="Footer: explore" className="flex flex-col gap-md">
            <ColumnTitle>Explore</ColumnTitle>
            <ul className="flex flex-col gap-sm">
              <li>
                <Link to="/events" className={linkClass}>
                  Upcoming events
                </Link>
              </li>
              <li>
                <Link to="/bookings" className={linkClass}>
                  Your bookings
                </Link>
              </li>
              {isAdmin && (
                <li>
                  <Link to="/admin" className={linkClass}>
                    Manage events
                  </Link>
                </li>
              )}
            </ul>
          </nav>

          <nav aria-label="Footer: categories" className="flex flex-col gap-md">
            <ColumnTitle>Categories</ColumnTitle>
            <ul className="flex flex-col gap-sm">
              {CATEGORIES.map((category) => (
                <li key={category}>
                  <Link to={`/events?category=${category}`} className={linkClass}>
                    {formatCategory(category)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-col gap-md">
            <ColumnTitle>Account</ColumnTitle>
            <ul className="flex flex-col gap-sm">
              <li className="text-label text-pearl-muted">
                Signed in as <span className="block truncate text-pearl">{session?.user.email}</span>
              </li>
              <li>
                <Link to="/settings" className={linkClass}>
                  Settings
                </Link>
              </li>
              <li>
                <button type="button" onClick={logout} className={linkClass}>
                  Sign out
                </button>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-md">
            <ColumnTitle>Booking</ColumnTitle>
            <ul className="flex flex-col gap-sm text-label text-pearl-muted">
              <li>Tickets go on sale until the show starts</li>
              <li>Cancel any time before it begins</li>
              <li>Seats come back on sale at once</li>
            </ul>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-sm border-y border-obsidian-line py-md">
          <p className="flex items-center gap-sm text-label text-lustre">
            <span aria-hidden="true" className="size-2 bg-lustre" />
            Book the moment.
          </p>
          <p className="text-label text-pearl-muted">Indore, India</p>
        </div>

        {/* The wordmark across the full width; decorative, the header logo already names the site. */}
        <img src={logoPearl} alt="" width={1439} height={301} loading="lazy" className="h-auto w-full select-none" />

        <div className="flex flex-wrap justify-between gap-sm border-t border-obsidian-line pt-md text-caption text-pearl-muted">
          <p>Built test-first for the Incubyte TDD kata</p>
          <p>© 2026 Evento</p>
        </div>
      </div>
    </footer>
  )
}
