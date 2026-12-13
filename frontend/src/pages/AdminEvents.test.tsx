import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { createEvent, listUpcomingEvents, type EventSummary } from '../api/events'
import { adminSession, renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

const demoPlay: EventSummary = {
  id: 2,
  code: 'DEMO-2',
  name: 'Demo Play',
  venue: 'Town Hall',
  category: 'theatre',
  date: '2027-04-01T18:00:00.000Z',
  ticketPrice: 150,
  seatsAvailable: 14,
  posterUrl: null,
}

const winterFest: EventSummary = {
  id: 12,
  code: 'FEST-2028',
  name: 'Winter Fest',
  venue: 'Indore, MP',
  category: 'concert',
  date: '2028-01-10T16:00:00.000Z',
  ticketPrice: 799,
  seatsAvailable: 200,
  posterUrl: '/posters/winter-fest.webp',
}

const openAdmin = async (events: EventSummary[]) => {
  vi.mocked(listUpcomingEvents).mockResolvedValue(events)
  renderRoute('/admin', { session: adminSession })
  await screen.findByRole('heading', { level: 1, name: 'Manage events' })
  return userEvent.setup()
}
const eventsTable = () => screen.findByRole('table', { name: 'Events' })
const form = () => within(screen.getByRole('dialog', { name: 'New event' }))

/** Fills the New event form with Winter Fest; the test runs in UTC, so 16:00 is 16:00Z. */
async function fillWinterFest(user: ReturnType<typeof userEvent.setup>) {
  await user.type(form().getByLabelText('Code'), 'FEST-2028')
  await user.type(form().getByLabelText('Name'), 'Winter Fest')
  await user.type(form().getByLabelText('Venue'), 'Indore, MP')
  await user.selectOptions(form().getByLabelText('Category'), 'concert')
  await user.type(form().getByLabelText('Date'), '2028-01-10')
  await user.type(form().getByLabelText('Time'), '16:00')
  await user.type(form().getByLabelText('Ticket price (₹)'), '799')
  await user.type(form().getByLabelText('Seats'), '200')
}

describe('Admin: manage events', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('is for admins only: a normal user who opens /admin is sent to the events', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([])
    renderRoute('/admin', { session: userSession })

    expect(await screen.findByRole('heading', { level: 1, name: 'Upcoming events' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Manage events' })).not.toBeInTheDocument()
  })

  it('tells screen readers it is loading while the events are fetched', async () => {
    vi.mocked(listUpcomingEvents).mockReturnValue(new Promise(() => {}))
    renderRoute('/admin', { session: adminSession })

    expect(await screen.findByRole('status')).toHaveTextContent('Loading events…')
  })

  it('opens from the Admin link in the menu', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([demoPlay])
    renderRoute('/events', { session: adminSession })
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    await user.click(within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: 'Admin' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Manage events' })).toBeInTheDocument()
  })

  it('lists upcoming events with their code, name, date and time, price and seats left', async () => {
    await openAdmin([demoPlay])

    const row = within(await eventsTable()).getByRole('row', { name: /Demo Play/ })
    expect(within(row).getByText('DEMO-2')).toBeInTheDocument()
    expect(within(row).getByText('Thu, 1 Apr, 2027 · 6:00 pm')).toBeInTheDocument()
    expect(within(row).getByText('₹150')).toBeInTheDocument()
    expect(within(row).getByText('14')).toBeInTheDocument()
  })

  it('creates an event from the New event form, then lists it', async () => {
    vi.mocked(createEvent).mockResolvedValue(winterFest)
    const user = await openAdmin([demoPlay])
    vi.mocked(listUpcomingEvents).mockResolvedValue([demoPlay, winterFest])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.type(form().getByLabelText('Poster URL (optional)'), '/posters/winter-fest.webp')
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(createEvent).toHaveBeenCalledWith(adminSession.token, {
      code: 'FEST-2028',
      name: 'Winter Fest',
      venue: 'Indore, MP',
      category: 'concert',
      date: '2028-01-10T16:00:00.000Z',
      ticketPrice: 799,
      seatsAvailable: 200,
      posterUrl: '/posters/winter-fest.webp',
    })
    expect(await screen.findByRole('status')).toHaveTextContent('Created Winter Fest.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(await eventsTable()).getByRole('row', { name: /Winter Fest/ })).toBeInTheDocument()
  })

  it('leaves out the poster when none is given', async () => {
    vi.mocked(createEvent).mockResolvedValue({ ...winterFest, posterUrl: null })
    const user = await openAdmin([])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(vi.mocked(createEvent).mock.calls[0][1]).not.toHaveProperty('posterUrl')
  })

  it('points out missing or invalid fields next to them, without calling the server', async () => {
    const user = await openAdmin([])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await user.type(form().getByLabelText('Ticket price (₹)'), '-5')
    await user.type(form().getByLabelText('Seats'), '2.5')
    await user.type(form().getByLabelText('Poster URL (optional)'), 'javascript:alert(1)')
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(form().getByLabelText('Code')).toHaveAccessibleDescription('Code is required')
    expect(form().getByLabelText('Date')).toHaveAccessibleDescription('Date is required')
    expect(form().getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription('Ticket price must be 0 or more')
    expect(form().getByLabelText('Seats')).toHaveAccessibleDescription('Seats must be a whole number of 0 or more')
    expect(form().getByLabelText('Poster URL (optional)')).toHaveAccessibleDescription(
      'Poster must be a /posters/ image or an https:// address',
    )
    expect(createEvent).not.toHaveBeenCalled()
  })

  it("checks the server's upper limits too: price and seats up to 1,000,000, a poster address up to 300 characters", async () => {
    const user = await openAdmin([])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await user.type(form().getByLabelText('Ticket price (₹)'), '1000001')
    await user.type(form().getByLabelText('Seats'), '1000001')
    await user.click(form().getByLabelText('Poster URL (optional)'))
    await user.paste(`https://example.com/${'p'.repeat(290)}.webp`)
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(form().getByLabelText('Ticket price (₹)')).toHaveAccessibleDescription('Ticket price must be at most 1000000')
    expect(form().getByLabelText('Seats')).toHaveAccessibleDescription('Seats available must be at most 1000000')
    expect(form().getByLabelText('Poster URL (optional)')).toHaveAccessibleDescription(
      'Poster address must be at most 300 characters',
    )
    expect(createEvent).not.toHaveBeenCalled()
  })

  it("shows the server's reason, such as a taken code, and keeps what was typed", async () => {
    vi.mocked(createEvent).mockRejectedValue(new ApiError('Event code already exists', 409))
    const user = await openAdmin([demoPlay])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(await form().findByRole('alert')).toHaveTextContent('Event code already exists')
    expect(form().getByLabelText('Code')).toHaveValue('FEST-2028')
  })

  it('stays open while saving, so a refusal such as a taken code is still shown', async () => {
    let refuse: (error: Error) => void = () => {}
    vi.mocked(createEvent).mockReturnValue(new Promise((_, reject) => (refuse = reject)))
    const user = await openAdmin([demoPlay])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(form().getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await user.keyboard('{Escape}')
    expect(screen.getByRole('dialog', { name: 'New event' })).toBeInTheDocument()
    refuse(new ApiError('Event code already exists', 409))
    expect(await form().findByRole('alert')).toHaveTextContent('Event code already exists')
  })

  it('sends the About text with a new event when one is written', async () => {
    vi.mocked(createEvent).mockResolvedValue(winterFest)
    const user = await openAdmin([])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.type(form().getByLabelText('About (optional)'), 'Snow, lights and live bands.')
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(vi.mocked(createEvent).mock.calls[0][1]).toMatchObject({ description: 'Snow, lights and live bands.' })
  })

  it('leaves out the About text when none is written', async () => {
    vi.mocked(createEvent).mockResolvedValue(winterFest)
    const user = await openAdmin([])

    await user.click(screen.getByRole('button', { name: 'New event' }))
    await fillWinterFest(user)
    await user.click(form().getByRole('button', { name: 'Create event' }))

    expect(vi.mocked(createEvent).mock.calls[0][1]).not.toHaveProperty('description')
  })
})
