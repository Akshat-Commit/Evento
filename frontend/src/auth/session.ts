import type { User } from '../api/auth'

/** Who is logged in: the token the API expects, and the user it belongs to. */
export interface Session {
  token: string
  user: User
}

const STORAGE_KEY = 'evento.session'

/**
 * The session survives page reloads in localStorage. Trade-off (README, known limitations):
 * a script injected into the page could read it, so the app never renders raw HTML.
 */
export function loadSession(): Session | null {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Partial<Session> | null
    return saved && typeof saved.token === 'string' && saved.user ? (saved as Session) : null
  } catch {
    return null // unreadable data counts as logged out
  }
}

export function saveSession(session: Session): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession(): void {
  localStorage.removeItem(STORAGE_KEY)
}
