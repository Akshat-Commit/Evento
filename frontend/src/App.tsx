import { MotionConfig } from 'motion/react'
import { BrowserRouter } from 'react-router'
import AppRoutes from './AppRoutes'
import { AuthProvider } from './auth/AuthContext'

/**
 * The Evento single-page app.
 * MotionConfig reducedMotion="user" makes every motion animation skip its movement
 * when the visitor's system asks for reduced motion.
 */
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  )
}
