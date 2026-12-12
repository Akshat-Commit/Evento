import { Navigate, Route, Routes } from 'react-router'
import RequireAuth from './auth/RequireAuth'
import AppShell from './components/AppShell'
import EventsPage from './pages/EventsPage'
import LoginPage from './pages/LoginPage'
import MyBookingsPage from './pages/MyBookingsPage'
import RegisterPage from './pages/RegisterPage'

/** Every page of the app, by URL. Kept apart from App so tests can render it in a MemoryRouter. */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/events" element={<EventsPage />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
        </Route>
      </Route>
      {/* Unknown pages go to the dashboard, which sends logged-out visitors on to login. */}
      <Route path="*" element={<Navigate to="/events" replace />} />
    </Routes>
  )
}
