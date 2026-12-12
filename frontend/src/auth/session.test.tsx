import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loginUser } from '../api/auth'
import { apiRequest } from '../api/client'
import { adminSession, renderRoute, userSession } from '../test/renderRoute'
import { loadSession } from './session'

vi.mock('../api/auth')
// These tests land on the dashboard; a plain (never reset) fake keeps its event list empty.
vi.mock('../api/events', () => ({ listUpcomingEvents: () => Promise.resolve([]) }))

describe('session and navigation shell', () => {
  afterEach(() => {
    vi.resetAllMocks()
    vi.unstubAllGlobals()
  })

  it('keeps a logged-in user logged in after a page reload', async () => {
    vi.mocked(loginUser).mockResolvedValue(userSession)
    const { unmount } = renderRoute('/login')
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Email'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'secret123')
    await user.click(screen.getByRole('button', { name: 'Log in' }))
    await screen.findByRole('heading', { name: 'Upcoming events' })

    unmount() // the "reload": everything in memory is gone
    renderRoute('/events')

    expect(screen.getByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
    expect(screen.getByText('Asha Rao')).toBeInTheDocument()
  })

  it('sends a logged-out visitor of a protected page to the login page', () => {
    renderRoute('/events')

    expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument()
  })

  it("shows the Evento brand, the user's name, and a menu with Events and My Bookings", async () => {
    renderRoute('/events', { session: userSession })

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Evento' })).toBeInTheDocument()
    expect(within(header).getByText('Asha Rao')).toBeInTheDocument()
    await userEvent.setup().click(within(header).getByRole('button', { name: 'Open menu' }))
    const menu = screen.getByRole('dialog', { name: 'Menu' })
    expect(within(menu).getByRole('link', { name: 'Events' })).toHaveAttribute('href', '/events')
    expect(within(menu).getByRole('link', { name: 'My Bookings' })).toHaveAttribute('href', '/bookings')
  })

  it('shows the Admin link only to admins', async () => {
    const user = userEvent.setup()
    const { unmount } = renderRoute('/events', { session: userSession })
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument()
    unmount()
    localStorage.clear()

    renderRoute('/events', { session: adminSession })
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    expect(screen.getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it('logs out: clears the session and returns to the login page', async () => {
    renderRoute('/events', { session: userSession })

    await userEvent.setup().click(screen.getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(loadSession()).toBeNull()
  })

  it('logs the user out and sends them to login when the server rejects their token', async () => {
    renderRoute('/events', { session: userSession })
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'Authentication required' }), { status: 401 })),
    )

    await act(() => apiRequest('/bookings/me', { token: userSession.token }).catch(() => undefined))

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(loadSession()).toBeNull()
  })
})
