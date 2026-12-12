import { BrowserRouter } from 'react-router'
import AppRoutes from './AppRoutes'

/** The Evento single-page app. */
export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
