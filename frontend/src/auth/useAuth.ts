import { createContext, useContext } from 'react'
import type { Session } from './session'

export interface AuthState {
  session: Session | null
  login: (session: Session) => void
  logout: () => void
}

export const AuthContext = createContext<AuthState | null>(null)

/** The current session and the login/logout actions. Must be used inside <AuthProvider>. */
export function useAuth(): AuthState {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
