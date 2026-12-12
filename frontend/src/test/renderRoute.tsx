import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import AppRoutes from '../AppRoutes'
import { AuthProvider } from '../auth/AuthContext'
import { saveSession, type Session } from '../auth/session'

interface RenderOptions {
  /** Start already logged in as this session, as if it was saved by an earlier visit. */
  session?: Session
}

/** Renders the app's pages as if the browser had opened `path`. */
export function renderRoute(path: string, { session }: RenderOptions = {}) {
  if (session) saveSession(session)
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

export const userSession: Session = {
  token: 'user-token',
  user: { id: 1, name: 'Asha Rao', email: 'asha@example.com', role: 'USER' },
}

export const adminSession: Session = {
  token: 'admin-token',
  user: { id: 2, name: 'Evento Admin', email: 'admin@example.com', role: 'ADMIN' },
}
