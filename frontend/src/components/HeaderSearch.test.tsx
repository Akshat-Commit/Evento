import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listUpcomingEvents, searchEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

const event = (id: number, name: string, venue: string): EventSummary => ({
  id,
  code: `EV-${id}`,
  name,
  venue,
  category: 'concert',
  date: '2026-12-20T14:30:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 20,
})

const sunburn = event(1, 'Sunburn Arena', 'Nehru Stadium')
const sunday = event(2, 'Sunday Jazz Brunch', 'Radisson Blu')

/** Opens the dashboard and returns the header search box and a user. */
const openWithSearch = async () => {
  renderRoute('/events', { session: userSession })
  const box = await within(screen.getByRole('banner')).findByRole('combobox', { name: 'Search events' })
  return { box, user: userEvent.setup() }
}
const suggestions = () => screen.findByRole('listbox', { name: 'Suggested events' })

describe('Live suggestions in the header search', () => {
  beforeEach(() => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([sunburn, sunday])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('suggests matching events with their date and venue while the user types', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn, sunday])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')

    const options = within(await suggestions()).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual([
      expect.stringContaining('Sunburn Arena'),
      expect.stringContaining('Sunday Jazz Brunch'),
    ])
    expect(options[0]).toHaveTextContent('Nehru Stadium')
    expect(options[0]).toHaveTextContent('Sun, 20 Dec')
    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'sun' })
    expect(box).toHaveAttribute('aria-expanded', 'true')
  })

  it('searches the new text on Enter once the user types on, instead of opening an old suggestion', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn, sunday])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')
    await suggestions()
    await user.keyboard('{ArrowDown}')
    await user.type(box, 'day{Enter}')

    await waitFor(() =>
      expect(within(screen.getByRole('banner')).getByRole('combobox', { name: 'Search events' })).toHaveValue('sunday'),
    )
    expect(searchEvents).not.toHaveBeenCalledWith(userSession.token, expect.objectContaining({ name: 'Sunburn Arena' }))
  })

  it('waits for two letters before suggesting anything', async () => {
    const { box, user } = await openWithSearch()

    await user.type(box, 's')

    await new Promise((resolve) => setTimeout(resolve, 400))
    expect(searchEvents).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('says so when nothing matches', async () => {
    vi.mocked(searchEvents).mockResolvedValue([])
    const { box, user } = await openWithSearch()

    await user.type(box, 'zzz')

    expect(await screen.findByText('No events match “zzz”')).toBeInTheDocument()
  })

  it('opens the search results for an event when its suggestion is clicked', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn, sunday])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')
    await user.click(within(await suggestions()).getByRole('option', { name: /Sunday Jazz Brunch/ }))

    expect(await screen.findByRole('heading', { name: 'Search results' })).toBeInTheDocument()
    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'Sunday Jazz Brunch' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('moves through the suggestions with the arrow keys and picks one with Enter', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn, sunday])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')
    const list = await suggestions()
    await user.keyboard('{ArrowDown}{ArrowDown}')

    const second = within(list).getByRole('option', { name: /Sunday Jazz Brunch/ })
    expect(second).toHaveAttribute('aria-selected', 'true')
    expect(box).toHaveAttribute('aria-activedescendant', second.id)

    await user.keyboard('{Enter}')
    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'Sunday Jazz Brunch' })
  })

  it('searches for the typed text when Enter is pressed with no suggestion chosen', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn, sunday])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')
    await suggestions()
    await user.keyboard('{Enter}')

    expect(await screen.findByRole('heading', { name: 'Search results' })).toBeInTheDocument()
    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'sun' })
  })

  it('closes the suggestions with Escape and keeps the typed text', async () => {
    vi.mocked(searchEvents).mockResolvedValue([sunburn])
    const { box, user } = await openWithSearch()

    await user.type(box, 'sun')
    await suggestions()
    await user.keyboard('{Escape}')

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(box).toHaveAttribute('aria-expanded', 'false')
    expect(box).toHaveValue('sun')
  })
})
