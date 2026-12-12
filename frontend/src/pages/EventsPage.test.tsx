import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { listUpcomingEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

const jazzNight: EventSummary = {
  id: 7,
  code: 'JAZZ-01',
  name: 'Jazz Under the Stars',
  venue: 'Blue Frog, Mumbai',
  category: 'concert',
  date: '2026-12-20T14:30:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 42,
}

const soldOutPlay: EventSummary = {
  id: 8,
  code: 'PLAY-01',
  name: 'Hamlet Tonight',
  venue: 'Prithvi Theatre',
  category: 'theatre',
  date: '2026-12-22T13:00:00.000Z',
  ticketPrice: 499.5,
  seatsAvailable: 0,
}

describe('Events dashboard', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  const openDashboard = () => renderRoute('/events', { session: userSession })

  it("shows each upcoming event's name, venue, category, date and time, price and seats left", async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazzNight])
    openDashboard()

    const card = await screen.findByRole('article', { name: 'Jazz Under the Stars' })
    expect(within(card).getByText('Blue Frog, Mumbai')).toBeInTheDocument()
    expect(within(card).getByText('Concert')).toBeInTheDocument()
    expect(within(card).getByText('Sun, 20 Dec, 2026')).toBeInTheDocument()
    expect(within(card).getByText('2:30 pm')).toBeInTheDocument()
    expect(within(card).getByText('₹1,500')).toBeInTheDocument()
    expect(within(card).getByText('42 seats left')).toBeInTheDocument()
    expect(listUpcomingEvents).toHaveBeenCalledWith(userSession.token)
  })

  it('shows a loading indicator while events are being fetched', () => {
    vi.mocked(listUpcomingEvents).mockReturnValue(new Promise(() => {}))
    openDashboard()

    expect(screen.getByRole('status')).toHaveTextContent('Loading events…')
  })

  it('shows a friendly empty state when there are no upcoming events', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([])
    openDashboard()

    expect(await screen.findByText('No upcoming events yet')).toBeInTheDocument()
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })

  it('shows an error with a retry action when events fail to load, and retrying loads them', async () => {
    vi.mocked(listUpcomingEvents)
      .mockRejectedValueOnce(new ApiError('Cannot reach the server. Check your connection and try again.', 0))
      .mockResolvedValueOnce([jazzNight])
    openDashboard()

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByRole('article', { name: 'Jazz Under the Stars' })).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('labels a sold-out event "Sold out" in text, not colour alone', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([soldOutPlay])
    openDashboard()

    const card = await screen.findByRole('article', { name: 'Hamlet Tonight' })
    // On the seats badge and on the disabled Book button.
    expect(within(card).getAllByText('Sold out')).toHaveLength(2)
    expect(within(card).queryByText(/seats? left/)).not.toBeInTheDocument()
    expect(within(card).getByText('₹499.50')).toBeInTheDocument()
  })

  it('says "1 seat left" (singular) when only one seat remains', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([{ ...jazzNight, seatsAvailable: 1 }])
    openDashboard()

    const card = await screen.findByRole('article', { name: 'Jazz Under the Stars' })
    expect(within(card).getByText('1 seat left')).toBeInTheDocument()
  })
})
