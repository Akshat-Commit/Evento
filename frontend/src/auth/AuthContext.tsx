import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { onUnauthorized } from '../api/client'
import { AuthContext } from './useAuth'
import { clearSession, loadSession, saveSession, type Session } from './session'

/** Holds the logged-in session for the whole app and keeps it in step with localStorage. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(loadSession)

  const login = useCallback((next: Session) => {
    saveSession(next)
    setSession(next)
  }, [])

  const logout = useCallback(() => {
    clearSession()
    setSession(null)
  }, [])

  // An expired or invalid token (401 on an authenticated call) ends the session.
  useEffect(() => onUnauthorized(logout), [logout])

  const value = useMemo(() => ({ session, login, logout }), [session, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
