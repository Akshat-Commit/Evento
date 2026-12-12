import { Navigate, Outlet } from 'react-router'
import { useAuth } from './useAuth'

/**
 * Lets only admins through to the pages inside it; anyone else goes back to the events.
 * The server checks the role on every admin request too, so this is about a clean experience.
 */
export default function RequireAdmin() {
  const { session } = useAuth()
  return session?.user.role === 'ADMIN' ? <Outlet /> : <Navigate to="/events" replace />
}
