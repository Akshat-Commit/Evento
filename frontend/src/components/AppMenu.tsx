import { motion } from 'motion/react'
import { useEffect, useRef, type KeyboardEvent } from 'react'
import { NavLink } from 'react-router'
import logoPearl from '../assets/evento-logo-pearl.webp'

const FOCUSABLE = 'a[href], button:not([disabled])'

interface AppMenuProps {
  isAdmin: boolean
  /** The signed-in user, shown at the foot of the menu. */
  name: string
  email: string
  onClose: () => void
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `focus-on-dark flex h-12 items-center gap-md rounded-md px-md text-body font-medium transition-colors duration-[120ms] ease-out ${
    isActive ? 'bg-obsidian-hover text-pearl' : 'text-pearl-muted hover:bg-obsidian-raised hover:text-pearl'
  }`

/**
 * The slide-in menu (DESIGN.md, Menu): an obsidian panel from the left with the main links, over a
 * blurred backdrop. It is a modal dialog: focus moves in and stays inside, Escape, the backdrop or
 * Close shut it, and choosing a link goes there and closes it. The opener puts focus back afterwards.
 */
export default function AppMenu({ isAdmin, name, email, onClose }: AppMenuProps) {
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('a[href]')?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const closeOnEscape = (keyEvent: globalThis.KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.body.style.overflow = overflow
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [onClose])

  // Tab and Shift+Tab wrap around inside the menu.
  const trapTab = (keyEvent: KeyboardEvent<HTMLDivElement>) => {
    if (keyEvent.key !== 'Tab' || !panel.current) return
    const focusable = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (keyEvent.shiftKey && document.activeElement === first) {
      keyEvent.preventDefault()
      last?.focus()
    } else if (!keyEvent.shiftKey && document.activeElement === last) {
      keyEvent.preventDefault()
      first?.focus()
    }
  }

  return (
    <div className="fixed inset-0 z-50">
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-primary/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
        onMouseDown={onClose}
      />
      <motion.div
        ref={panel}
        id="app-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        onKeyDown={trapTab}
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
        className="bg-obsidian-texture absolute inset-y-0 left-0 flex w-[min(20rem,85vw)] flex-col gap-lg border-r border-obsidian-line p-md text-pearl shadow-card"
      >
        <div className="flex items-center justify-between gap-md">
          <img src={logoPearl} alt="" width={1439} height={301} className="h-auto w-24" />
          <button
            type="button"
            aria-label="Close menu"
            onClick={onClose}
            className="focus-on-dark grid size-11 place-items-center rounded-full text-pearl-muted transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover hover:text-pearl"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" className="size-4">
              <path d="m4 4 8 8M12 4l-8 8" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <nav aria-label="Main">
          <ul className="flex flex-col gap-xs">
            <li>
              <NavLink to="/events" end className={linkClass} onClick={onClose}>
                Events
              </NavLink>
            </li>
            <li>
              <NavLink to="/bookings" className={linkClass} onClick={onClose}>
                My Bookings
              </NavLink>
            </li>
            <li>
              <NavLink to="/settings" className={linkClass} onClick={onClose}>
                Settings
              </NavLink>
            </li>
            {isAdmin && (
              <li>
                <NavLink to="/admin" className={linkClass} onClick={onClose}>
                  Admin
                </NavLink>
              </li>
            )}
          </ul>
        </nav>

        <div className="mt-auto border-t border-obsidian-line pt-md">
          <p className="truncate text-label text-pearl">{name}</p>
          <p className="truncate text-caption text-pearl-muted">{email}</p>
        </div>
      </motion.div>
    </div>
  )
}
