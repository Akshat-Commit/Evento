import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import AppRoutes from '../AppRoutes'

/** Renders the app's pages as if the browser had opened `path`. */
export function renderRoute(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  )
}
