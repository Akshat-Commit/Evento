import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelBooking, listMyBookings } from '../api/bookings'
import { ApiError } from '../api/client'
import { listUpcomingEvents } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/bookings')
vi.mock('../api/events')

/** A booking as GET /api/bookings/me returns it, with the basic details of its event. */
function makeBooking(id: number, name: string, overrides: { status?: string; eventDate?: string; tickets?: number } = {}) {
  const tickets = overrides.tickets ?? 2
  return {
    id,
    userId: userSession.user.id,
    eventId: 100 + id,
    tickets,
    totalPrice: tickets * 150,
    bookedAt: '2026-12-12T08:00:00.000Z',
    status: overrides.status ?? 'CONFIRMED',
    event: { id: 100 + id, name, venue: 'Town Hall', date: overrides.eventDate ?? '2027-04-01T18:00:00.000Z' },
  }
}

const demoPlay = makeBooking(1, 'Demo Play')
const cancelledShow = makeBooking(2, 'Comedy Hour', { status: 'CANCELLED' })
const pastGig = makeBooking(3, 'Last Year Live', { eventDate: '2026-01-10T18:00:00.000Z' })

const openMyBookings = async (bookings: ReturnType<typeof makeBooking>[]) => {
  vi.mocked(listMyBookings).mockResolvedValue(bookings)
  renderRoute('/bookings', { session: userSession })
  await screen.findByRole('heading', { level: 1, name: 'My Bookings' })
  return userEvent.setup()
}
const bookingCard = (name: string) => screen.findByRole('article', { name })

describe('My Bookings', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('opens from the My Bookings link in the menu', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([])
    vi.mocked(listMyBookings).mockResolvedValue([demoPlay])
    renderRoute('/events', { session: userSession })

    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'My Bookings' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'My Bookings' })).toBeInTheDocument()
    expect(listMyBookings).toHaveBeenCalledWith(userSession.token)
  })

  it("shows each booking's event, date and time, tickets, total, booking date and status", async () => {
    await openMyBookings([demoPlay])

    const card = await bookingCard('Demo Play')
    expect(within(card).getByText('Town Hall')).toBeInTheDocument()
    expect(within(card).getByText('Thu, 1 Apr, 2027 · 6:00 pm')).toBeInTheDocument()
    expect(within(card).getByText('2 tickets')).toBeInTheDocument()
    expect(within(card).getByText('₹300')).toBeInTheDocument()
    expect(within(card).getByText('Booked Sat, 12 Dec, 2026')).toBeInTheDocument()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
  })

  it('offers Cancel only on confirmed bookings for events that have not started', async () => {
    await openMyBookings([demoPlay, cancelledShow, pastGig])

    expect(within(await bookingCard('Demo Play')).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument()
    const cancelled = await bookingCard('Comedy Hour')
    expect(within(cancelled).getByText('Cancelled')).toBeInTheDocument()
    expect(within(cancelled).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(within(await bookingCard('Last Year Live')).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('says the show is live, instead of offering Cancel, once a booked event has started', async () => {
    // The clock is frozen at 09:00 UTC on 1 Dec 2026; this show began an hour earlier.
    const liveShow = makeBooking(4, 'Morning Jazz', { eventDate: '2026-12-01T08:00:00.000Z' })
    await openMyBookings([liveShow])

    const card = await bookingCard('Morning Jazz')
    expect(within(card).getByText('Live now')).toBeInTheDocument()
    expect(within(card).getByText("The show has started, so this booking can't be cancelled.")).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
  })

  it('says the event is over, instead of offering Cancel, once it is long past', async () => {
    await openMyBookings([pastGig])

    const card = await bookingCard('Last Year Live')
    expect(within(card).getByText('Event over')).toBeInTheDocument()
    expect(within(card).getByText("This event has ended, so this booking can't be cancelled.")).toBeInTheDocument()
    expect(within(card).queryByText('Live now')).not.toBeInTheDocument()
  })

  it('adds no live or ended note to a booking that was already cancelled', async () => {
    await openMyBookings([makeBooking(5, 'Old Comedy', { status: 'CANCELLED', eventDate: '2026-01-10T18:00:00.000Z' })])

    const card = await bookingCard('Old Comedy')
    expect(within(card).queryByText('Event over')).not.toBeInTheDocument()
    expect(within(card).queryByText(/can't be cancelled/)).not.toBeInTheDocument()
  })

  it('asks before cancelling; Keep booking leaves it as it was', async () => {
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    expect(within(card).getByText('Cancel 2 tickets for Demo Play?')).toBeInTheDocument()

    await user.click(within(card).getByRole('button', { name: 'Keep booking' }))

    expect(within(card).queryByText('Cancel 2 tickets for Demo Play?')).not.toBeInTheDocument()
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
    expect(cancelBooking).not.toHaveBeenCalled()
  })

  it('cancels after confirming: the booking shows as Cancelled and the user is told the tickets are back on sale', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ ...demoPlay, status: 'CANCELLED' })
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await user.click(within(card).getByRole('button', { name: 'Yes, cancel' }))

    expect(cancelBooking).toHaveBeenCalledWith(userSession.token, demoPlay.id)
    expect(await within(card).findByText('Cancelled')).toBeInTheDocument()
    expect(within(card).queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Cancelled 2 tickets for Demo Play. They are back on sale.')
  })

  it('confirms the cancel in a toast that can be dismissed', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ ...demoPlay, status: 'CANCELLED' })
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await user.click(within(card).getByRole('button', { name: 'Yes, cancel' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Cancelled 2 tickets for Demo Play.')

    await user.click(screen.getByRole('button', { name: 'Dismiss' }))

    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('keeps keyboard focus in place: on Keep booking when asked, back on Cancel booking when kept', async () => {
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    expect(within(card).getByRole('button', { name: 'Keep booking' })).toHaveFocus()

    await user.click(within(card).getByRole('button', { name: 'Keep booking' }))
    expect(within(card).getByRole('button', { name: 'Cancel booking' })).toHaveFocus()
  })

  it('moves focus to the booking once it is cancelled, as its buttons are gone', async () => {
    vi.mocked(cancelBooking).mockResolvedValue({ ...demoPlay, status: 'CANCELLED' })
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await user.click(within(card).getByRole('button', { name: 'Yes, cancel' }))

    await within(card).findByText('Cancelled')
    expect(card).toHaveFocus()
  })

  it("shows the server's reason when a cancel is refused, and keeps the booking", async () => {
    vi.mocked(cancelBooking).mockRejectedValue(new ApiError('Event has already started', 400))
    const user = await openMyBookings([demoPlay])
    const card = await bookingCard('Demo Play')

    await user.click(within(card).getByRole('button', { name: 'Cancel booking' }))
    await user.click(within(card).getByRole('button', { name: 'Yes, cancel' }))

    expect(await within(card).findByRole('alert')).toHaveTextContent('Event has already started')
    expect(within(card).getByText('Confirmed')).toBeInTheDocument()
  })

  it('says so when there are no bookings yet, with a way back to the events', async () => {
    await openMyBookings([])

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/events')
  })

  it('shows an error with Try again when the bookings cannot be loaded', async () => {
    vi.mocked(listMyBookings).mockRejectedValueOnce(new ApiError('Cannot reach the server', 0)).mockResolvedValue([demoPlay])
    renderRoute('/bookings', { session: userSession })

    expect(await screen.findByRole('alert')).toHaveTextContent('Cannot reach the server')
    await userEvent.setup().click(screen.getByRole('button', { name: 'Try again' }))

    expect(await bookingCard('Demo Play')).toBeInTheDocument()
  })
})
