import { useCallback, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import logoPearl from '../assets/evento-logo-pearl.webp'
import { useAuth } from '../auth/useAuth'
import AppFooter from './AppFooter'
import AppMenu from './AppMenu'
import HeaderSearch from './HeaderSearch'
import PageTransition from './PageTransition'
import ToastProvider from './ToastProvider'

/** "Asha Rao" → "AR", for the avatar circle. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/**
 * The obsidian header (DESIGN.md, header) above every logged-in page: the two-line menu button and the
 * logo on the left, search in the middle, the user and Log out at the far right. The button opens the
 * slide-in menu (AppMenu) with the page links. On phones search moves to a second row.
 */
export default function AppShell() {
  const { session, logout } = useAuth()
  const user = session?.user
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    menuButton.current?.focus()
  }, [])

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-pearl">
        <header className="bg-obsidian-texture sticky top-0 z-40 border-b border-obsidian-line text-pearl">
          {/* Full width: the menu button hugs the left edge and Log out the right; search sits centred between them. */}
          <div className="grid min-h-16 grid-cols-[1fr_auto] items-center gap-x-md gap-y-sm px-md py-sm sm:px-lg lg:grid-cols-[auto_minmax(0,1fr)_auto]">
            <div className="order-1 flex items-center gap-md justify-self-start sm:gap-lg">
              {/* Two lines, the menu button: it opens the slide-in menu with the page links. */}
              <button
                ref={menuButton}
                type="button"
                aria-label="Open menu"
                aria-expanded={menuOpen}
                aria-controls="app-menu"
                onClick={() => setMenuOpen(true)}
                className="focus-on-dark grid size-11 place-items-center rounded-full border border-obsidian-line bg-obsidian-raised text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4">
                  <path d="M2.5 5.5h11M2.5 10.5h11" strokeLinecap="round" />
                </svg>
              </button>
              <NavLink to="/events" className="focus-on-dark rounded-sm">
                <img src={logoPearl} alt="Evento" width={1439} height={301} className="h-auto w-28 sm:w-36" />
              </NavLink>
            </div>

            <div className="order-3 col-span-2 w-full justify-self-center lg:order-2 lg:col-span-1 lg:max-w-[30rem]">
              <HeaderSearch />
            </div>

            <div className="order-2 flex items-center gap-sm justify-self-end lg:order-3">
              <span
                aria-hidden="true"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-lustre text-caption font-semibold text-primary"
              >
                {initials(user?.name ?? '')}
              </span>
              <span className="hidden max-w-[10rem] truncate text-label text-pearl sm:inline">{user?.name}</span>
              <button
                type="button"
                onClick={logout}
                className="focus-on-dark flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-obsidian-line bg-obsidian-hover px-4 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:border-pearl-muted hover:bg-pearl hover:text-primary"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
                  <path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.5 8H6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Log out
              </button>
            </div>
          </div>
        </header>
        {menuOpen && user && (
          <AppMenu isAdmin={user.role === 'ADMIN'} name={user.name} email={user.email} onClose={closeMenu} />
        )}
        {/* Keyed by path: a new page plays the enter transition; a new search on the same page does not. */}
        <PageTransition key={pathname} className="flex-1">
          <Outlet />
        </PageTransition>
        <AppFooter />
      </div>
    </ToastProvider>
  )
}
