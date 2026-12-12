import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import logoPearl from '../assets/evento-logo-pearl.webp'
import { useAuth } from '../auth/useAuth'
import AppFooter from './AppFooter'
import HeaderSearch from './HeaderSearch'
import PageTransition from './PageTransition'
import ToastProvider from './ToastProvider'

/** Links sit in a raised pill in the middle of the header; the current page gets a lighter segment. */
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `focus-on-dark relative isolate flex h-11 items-center rounded-full px-4 text-label font-medium transition-colors duration-[120ms] ease-out ${
    isActive ? 'text-pearl' : 'text-pearl-muted hover:text-pearl'
  }`

/**
 * One header link. The lighter segment behind the current page is a single shared element
 * (layoutId), so it slides from link to link instead of jumping (surface-enter timing).
 * MotionConfig's reduced-motion setting turns the slide into a jump.
 */
function NavPillLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <NavLink to={to} className={navLinkClass}>
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="nav-active-segment"
              aria-hidden="true"
              className="absolute inset-0 -z-10 rounded-full bg-obsidian-hover"
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            />
          )}
          {children}
        </>
      )}
    </NavLink>
  )
}

/** "Asha Rao" → "AR", for the avatar circle. */
function initials(name: string): string {
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase()
}

/**
 * The obsidian header (DESIGN.md, header) above every logged-in page. From 1024px: the menu, then the
 * logo, then search, with the user and Log out at the far right. On phones: logo and user on the first
 * row, search on the second, the menu on the third.
 */
export default function AppShell() {
  const { session, logout } = useAuth()
  const user = session?.user
  const { pathname } = useLocation()

  return (
    <ToastProvider>
      <div className="flex min-h-screen flex-col bg-pearl">
        <header className="bg-obsidian-texture sticky top-0 z-40 border-b border-obsidian-line text-pearl">
          <div className="mx-auto grid min-h-16 max-w-[1200px] grid-cols-[1fr_auto] items-center gap-x-md gap-y-sm px-md py-sm sm:px-lg lg:grid-cols-[auto_auto_1fr_auto]">
            <nav
              aria-label="Main"
              className="order-4 col-span-2 flex items-center gap-1 justify-self-center rounded-full border border-obsidian-line bg-obsidian-raised p-1 lg:order-1 lg:col-span-1 lg:justify-self-start"
            >
              <NavPillLink to="/events">Events</NavPillLink>
              <NavPillLink to="/bookings">My Bookings</NavPillLink>
              {user?.role === 'ADMIN' && <NavPillLink to="/admin">Admin</NavPillLink>}
            </nav>

            <NavLink to="/events" className="focus-on-dark order-1 justify-self-start rounded-sm lg:order-2">
              <img src={logoPearl} alt="Evento" width={1439} height={301} className="h-auto w-24" />
            </NavLink>

            <div className="order-3 col-span-2 w-full justify-self-center lg:col-span-1 lg:max-w-[26rem]">
              <HeaderSearch />
            </div>

            <div className="order-2 flex items-center gap-sm justify-self-end lg:order-4">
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
                className="focus-on-dark flex h-11 items-center gap-2 rounded-full border border-obsidian-line bg-obsidian-hover px-4 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:border-pearl-muted hover:bg-pearl hover:text-primary"
              >
                <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
                  <path d="M6 2.5H3.5a1 1 0 0 0-1 1v9a1 1 0 0 0 1 1H6M10.5 11 13.5 8l-3-3M13.5 8H6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Log out
              </button>
            </div>
          </div>
        </header>
        {/* Keyed by path: a new page plays the enter transition; a new search on the same page does not. */}
        <PageTransition key={pathname} className="flex-1">
          <Outlet />
        </PageTransition>
        <AppFooter />
      </div>
    </ToastProvider>
  )
}
