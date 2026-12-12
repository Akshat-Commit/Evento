import { NavLink, Outlet } from 'react-router'
import logoPearl from '../assets/evento-logo-pearl.webp'
import { useAuth } from '../auth/useAuth'

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `focus-on-dark flex h-11 items-center rounded-md px-3 text-label font-medium transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover hover:text-pearl ${
    isActive ? 'text-pearl' : 'text-pearl-muted'
  }`

/** The obsidian header (DESIGN.md, header) above every logged-in page. */
export default function AppShell() {
  const { session, logout } = useAuth()
  const user = session?.user

  return (
    <div className="min-h-screen bg-pearl">
      <header className="bg-obsidian-texture text-pearl">
        <div className="mx-auto flex min-h-16 max-w-[1200px] flex-wrap items-center gap-x-md gap-y-xs px-md py-sm sm:px-lg">
          <NavLink to="/events" className="focus-on-dark mr-sm rounded-sm">
            <img src={logoPearl} alt="Evento" width={1439} height={301} className="h-auto w-24" />
          </NavLink>
          <nav aria-label="Main" className="flex items-center gap-xs">
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
            {user?.role === 'ADMIN' && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
          <div className="ml-auto flex items-center gap-sm">
            <span className="max-w-[12rem] truncate text-label text-pearl-muted">{user?.name}</span>
            <button
              type="button"
              onClick={logout}
              className="focus-on-dark h-11 rounded-md px-3 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <Outlet />
    </div>
  )
}
