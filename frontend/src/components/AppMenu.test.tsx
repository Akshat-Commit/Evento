import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listMyBookings } from '../api/bookings'
import { listUpcomingEvents } from '../api/events'
import { loadSession } from '../auth/session'
import { adminSession, renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')
vi.mock('../api/bookings')

const menuButton = () => within(screen.getByRole('banner')).getByRole('button', { name: 'Open menu' })
const menu = () => screen.getByRole('dialog', { name: 'Menu' })

describe('The slide-in menu', () => {
  beforeEach(() => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([])
    vi.mocked(listMyBookings).mockResolvedValue([])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('opens from the menu button with Events, My Bookings and Settings, marking the current page', async () => {
    renderRoute('/events', { session: userSession })
    const user = userEvent.setup()
    expect(menuButton()).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()

    await user.click(menuButton())

    expect(menuButton()).toHaveAttribute('aria-expanded', 'true')
    const links = within(within(menu()).getByRole('navigation', { name: 'Main' })).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Events', '/events'],
      ['My Bookings', '/bookings'],
      ['Settings', '/settings'],
    ])
    expect(within(menu()).getByRole('link', { name: 'Events' })).toHaveAttribute('aria-current', 'page')
  })

  it('adds Admin to the menu for admins only', async () => {
    renderRoute('/events', { session: adminSession })

    await userEvent.setup().click(menuButton())

    expect(within(menu()).getByRole('link', { name: 'Admin' })).toHaveAttribute('href', '/admin')
  })

  it('goes to the chosen page and closes', async () => {
    renderRoute('/events', { session: userSession })
    const user = userEvent.setup()

    await user.click(menuButton())
    await user.click(within(menu()).getByRole('link', { name: 'My Bookings' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'My Bookings' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
  })

  it('moves focus into the menu, and back to the menu button when Escape closes it', async () => {
    renderRoute('/events', { session: userSession })
    const user = userEvent.setup()

    await user.click(menuButton())
    expect(menu()).toContainElement(document.activeElement as HTMLElement)

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
    expect(menuButton()).toHaveFocus()
  })

  it('closes with its Close button', async () => {
    renderRoute('/events', { session: userSession })
    const user = userEvent.setup()

    await user.click(menuButton())
    await user.click(within(menu()).getByRole('button', { name: 'Close menu' }))

    expect(screen.queryByRole('dialog', { name: 'Menu' })).not.toBeInTheDocument()
  })
})

describe('Settings', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it("shows the account's name, email and role", async () => {
    renderRoute('/settings', { session: userSession })

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    const account = screen.getByRole('region', { name: 'Account' })
    expect(within(account).getByText('Asha Rao')).toBeInTheDocument()
    expect(within(account).getByText('asha@example.com')).toBeInTheDocument()
    expect(within(account).getByText('User')).toBeInTheDocument()
  })

  it('logs out from the Settings page', async () => {
    renderRoute('/settings', { session: adminSession })

    await userEvent.setup().click(within(screen.getByRole('region', { name: 'Account' })).getByRole('button', { name: 'Log out' }))

    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(loadSession()).toBeNull()
  })
})
