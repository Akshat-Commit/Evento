import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { bookTickets } from '../api/bookings'
import { ApiError } from '../api/client'
import { listUpcomingEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')
vi.mock('../api/bookings')

const summerFest: EventSummary = {
  id: 4,
  code: 'FEST-2027',
  name: 'Summer Music Fest',
  venue: 'Indore, MP',
  category: 'concert',
  date: '2027-05-24T10:30:00.000Z',
  ticketPrice: 1499,
  seatsAvailable: 500,
  posterUrl: '/posters/summer-music-fest.webp',
}

const lastSeats: EventSummary = {
  id: 5,
  code: 'TALK-2027',
  name: 'Design Systems Day',
  venue: 'Expo Hall',
  category: 'conference',
  date: '2027-06-02T04:30:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 3,
}

const soldOut: EventSummary = { ...lastSeats, id: 6, code: 'PLAY-2027', name: 'Hamlet Tonight', seatsAvailable: 0 }
const started: EventSummary = { ...lastSeats, id: 7, code: 'OLD-2020', name: 'Yesterday Live', date: '2020-01-01T10:00:00.000Z' }

/** Opens the dashboard with these events and waits for their cards. */
const openDashboard = async (events: EventSummary[]) => {
  vi.mocked(listUpcomingEvents).mockResolvedValue(events)
  renderRoute('/events', { session: userSession })
  await screen.findByRole('list', { name: 'Events' })
  return userEvent.setup()
}
const card = (name: string) => screen.getByRole('article', { name })
const bookButtonOn = (name: string) => within(card(name)).getByRole('button', { name: 'Book tickets' })
const dialog = () => screen.getByRole('dialog')

describe('Booking tickets', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it("opens a booking dialog for the card's event with 1 ticket and its price as the total", async () => {
    const user = await openDashboard([summerFest])

    await user.click(bookButtonOn('Summer Music Fest'))

    expect(dialog()).toHaveAccessibleName('Summer Music Fest')
    expect(within(dialog()).getByText('1 ticket')).toBeInTheDocument()
    expect(within(dialog()).getByText('₹1,499')).toBeInTheDocument()
  })

  it('changes the ticket count with the stepper, from 1 up to the seats left, and keeps the total live', async () => {
    const user = await openDashboard([lastSeats])
    await user.click(bookButtonOn('Design Systems Day'))
    const fewer = within(dialog()).getByRole('button', { name: 'Fewer tickets' })
    const more = within(dialog()).getByRole('button', { name: 'More tickets' })

    expect(fewer).toBeDisabled()
    await user.click(more)
    await user.click(more)

    expect(within(dialog()).getByText('3 tickets')).toBeInTheDocument()
    expect(within(dialog()).getByText('₹1,500')).toBeInTheDocument()
    expect(more).toBeDisabled()

    await user.click(fewer)
    expect(within(dialog()).getByText('2 tickets')).toBeInTheDocument()
    expect(within(dialog()).getByText('₹1,000')).toBeInTheDocument()
  })

  it('books the tickets, confirms it, and shows the seats left after the booking', async () => {
    vi.mocked(bookTickets).mockResolvedValue({
      id: 31,
      eventId: summerFest.id,
      tickets: 2,
      totalPrice: 2998,
      status: 'CONFIRMED',
    })
    const user = await openDashboard([summerFest])
    vi.mocked(listUpcomingEvents).mockResolvedValue([{ ...summerFest, seatsAvailable: 498 }])

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.click(within(dialog()).getByRole('button', { name: 'More tickets' }))
    await user.click(within(dialog()).getByRole('button', { name: 'Confirm booking' }))

    expect(bookTickets).toHaveBeenCalledWith(userSession.token, summerFest.id, 2)
    expect(await within(dialog()).findByRole('status')).toHaveTextContent(
      'Booked 2 tickets for Summer Music Fest. Total paid ₹2,998.',
    )
    expect(await within(card('Summer Music Fest')).findByText('498 seats left')).toBeInTheDocument()
  })

  it("shows the server's reason in the dialog when a booking fails, so the user can try again", async () => {
    vi.mocked(bookTickets).mockRejectedValue(new ApiError('Not enough seats available', 400))
    const user = await openDashboard([summerFest])

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.click(within(dialog()).getByRole('button', { name: 'Confirm booking' }))

    expect(await within(dialog()).findByRole('alert')).toHaveTextContent('Not enough seats available')
    expect(within(dialog()).getByRole('button', { name: 'Confirm booking' })).toBeEnabled()
  })

  it('cannot book a sold-out event or one that has already started', async () => {
    await openDashboard([soldOut, started])

    expect(within(card('Hamlet Tonight')).getByRole('button', { name: 'Sold out' })).toBeDisabled()
    expect(within(card('Yesterday Live')).getByRole('button', { name: 'Started' })).toBeDisabled()
  })

  it('marks a show that is on right now as Live now, with booking closed, in its card and the spotlight', async () => {
    // The test clock is 1 Dec 2026, 9:00 UTC; this show began at 8:00.
    const liveShow = { ...summerFest, id: 21, name: 'Morning Jazz', date: '2026-12-01T08:00:00.000Z' }
    await openDashboard([liveShow])

    const liveCard = card('Morning Jazz')
    expect(within(liveCard).getByText('Live now')).toBeInTheDocument()
    expect(within(liveCard).getByRole('button', { name: 'Booking closed' })).toBeDisabled()
    const spotlight = screen.getByRole('region', { name: 'Featured events' })
    expect(within(spotlight).getByText('Live now')).toBeInTheDocument()
    expect(within(spotlight).getByRole('button', { name: 'Booking closed' })).toBeDisabled()
  })

  it('stays open while the booking is being confirmed, so it cannot vanish half-way', async () => {
    let answer: (booking: Awaited<ReturnType<typeof bookTickets>>) => void = () => {}
    vi.mocked(bookTickets).mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const user = await openDashboard([summerFest])

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.click(within(dialog()).getByRole('button', { name: 'Confirm booking' }))
    await user.keyboard('{Escape}')

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    answer({
      id: 1,
      userId: userSession.user.id,
      eventId: summerFest.id,
      tickets: 1,
      totalPrice: 1499,
      bookedAt: '2026-12-01T09:00:00.000Z',
      status: 'CONFIRMED',
      event: { id: summerFest.id, name: summerFest.name, venue: summerFest.venue, date: summerFest.date },
    })
    expect(await within(dialog()).findByRole('status')).toHaveTextContent('Booked 1 ticket for Summer Music Fest.')
  })

  it('features bookable events in the spotlight before a show that is already on', async () => {
    const liveShow = { ...summerFest, id: 21, name: 'Morning Jazz', date: '2026-12-01T08:00:00.000Z' }
    await openDashboard([liveShow, summerFest])

    const spotlight = screen.getByRole('region', { name: 'Featured events' })
    expect(within(spotlight).getByRole('heading', { name: 'Summer Music Fest' })).toBeInTheDocument()
    expect(within(spotlight).getByRole('button', { name: 'Book tickets' })).toBeEnabled()
  })

  it('books from the spotlight too', async () => {
    const user = await openDashboard([summerFest])
    const spotlight = screen.getByRole('region', { name: 'Featured events' })

    await user.click(within(spotlight).getByRole('button', { name: 'Book tickets' }))

    expect(dialog()).toHaveAccessibleName('Summer Music Fest')
  })

  it('closes with Cancel or Escape without booking, and puts focus back on the Book button', async () => {
    const user = await openDashboard([summerFest])

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.click(within(dialog()).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(bookButtonOn('Summer Music Fest')).toHaveFocus())

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(bookButtonOn('Summer Music Fest')).toHaveFocus())

    expect(bookTickets).not.toHaveBeenCalled()
  })

  it('after booking, moves focus to Done and still closes with Escape, back to the Book button', async () => {
    vi.mocked(bookTickets).mockResolvedValue({ id: 32, eventId: summerFest.id, tickets: 1, totalPrice: 1499, status: 'CONFIRMED' })
    const user = await openDashboard([summerFest])

    await user.click(bookButtonOn('Summer Music Fest'))
    await user.click(within(dialog()).getByRole('button', { name: 'Confirm booking' }))
    await within(dialog()).findByRole('status')

    expect(within(dialog()).getByRole('button', { name: 'Done' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    await waitFor(() => expect(bookButtonOn('Summer Music Fest')).toHaveFocus())
  })

  it("shows the event's poster and its About text next to the ticket picker", async () => {
    const about = 'Three days of live music, food stalls and art under the open sky.'
    const user = await openDashboard([{ ...summerFest, description: about }])

    await user.click(bookButtonOn('Summer Music Fest'))

    expect(within(dialog()).getByRole('img', { name: 'Poster for Summer Music Fest' })).toHaveAttribute(
      'src',
      '/posters/summer-music-fest.webp',
    )
    expect(within(dialog()).getByRole('heading', { name: 'About' })).toBeInTheDocument()
    expect(within(dialog()).getByText(about)).toBeInTheDocument()
    expect(within(dialog()).getByRole('button', { name: 'Confirm booking' })).toBeInTheDocument()
  })

  it('leaves out the poster and the About section when the event has neither', async () => {
    const user = await openDashboard([lastSeats])

    await user.click(bookButtonOn('Design Systems Day'))

    expect(within(dialog()).queryByRole('img')).not.toBeInTheDocument()
    expect(within(dialog()).queryByRole('heading', { name: 'About' })).not.toBeInTheDocument()
    expect(within(dialog()).getByRole('button', { name: 'Confirm booking' })).toBeInTheDocument()
  })
})
