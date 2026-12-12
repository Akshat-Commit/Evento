import { Navigate, Outlet } from 'react-router'
import { useAuth } from './useAuth'

/** Lets only logged-in users through to the pages inside it; everyone else goes to the login page. */
export default function RequireAuth() {
  const { session } = useAuth()
  return session ? <Outlet /> : <Navigate to="/login" replace />
}
