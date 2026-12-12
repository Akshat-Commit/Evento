import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { listUpcomingEvents, searchEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

function makeEvent(id: number, name: string, category: EventSummary['category']): EventSummary {
  return {
    id,
    code: `EV-${id}`,
    name,
    venue: `${name} Venue`,
    category,
    date: `2026-12-${10 + id}T14:30:00.000Z`,
    ticketPrice: 500,
    seatsAvailable: 20,
  }
}

const jazz = makeEvent(1, 'Jazz Under the Stars', 'concert')
const hamlet = makeEvent(2, 'Hamlet Tonight', 'theatre')
const derby = makeEvent(3, 'City Derby', 'sports')

/** Opens the dashboard (optionally at a URL with search parameters) once its events have loaded. */
const openDashboard = async (path = '/events') => {
  renderRoute(path, { session: userSession })
  await screen.findByRole('region', { name: 'Featured events' })
  return userEvent.setup()
}
const headerSearchBox = () => within(screen.getByRole('banner')).getByRole('searchbox', { name: 'Search events' })
const filtersForm = () => screen.getByRole('form', { name: 'Filter events' })
const eventList = () => screen.findByRole('list', { name: 'Events' })

describe('Search from the header', () => {
  beforeEach(() => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, derby])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('searches by name from the header and shows the matching events', async () => {
    vi.mocked(searchEvents).mockResolvedValue([jazz])
    const user = await openDashboard()

    await user.type(headerSearchBox(), 'jazz{Enter}')

    expect(searchEvents).toHaveBeenCalledWith(userSession.token, { name: 'jazz' })
    expect(await screen.findByRole('heading', { name: 'Search results' })).toBeInTheDocument()
    const cards = within(await eventList()).getAllByRole('article')
    expect(cards).toHaveLength(1)
    expect(cards[0]).toHaveAccessibleName('Jazz Under the Stars')
  })

  it('runs the search in the address, so a shared or reloaded link shows the same results', async () => {
    vi.mocked(searchEvents).mockResolvedValue([jazz])
    await openDashboard('/events?name=jazz')

    expect(await screen.findByRole('heading', { name: 'Search results' })).toBeInTheDocument()
    expect(searchEvents).toHaveBeenCalledWith(userSession.token, { name: 'jazz' })
    expect(headerSearchBox()).toHaveValue('jazz')
  })

  it('keeps filters already applied when searching from the header', async () => {
    vi.mocked(searchEvents).mockResolvedValue([jazz])
    const user = await openDashboard('/events?minPrice=100')

    await user.type(headerSearchBox(), 'jazz{Enter}')

    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'jazz', minPrice: 100 })
  })

  it('combines the chosen category tile with the header search', async () => {
    vi.mocked(searchEvents).mockResolvedValue([hamlet])
    const user = await openDashboard()

    await user.click(within(screen.getByRole('group', { name: 'Explore events' })).getByRole('button', { name: 'Theatre' }))
    await user.type(headerSearchBox(), 'hamlet{Enter}')

    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'hamlet', category: 'theatre' })
  })

  it("shows the server's message when a search fails", async () => {
    vi.mocked(searchEvents).mockRejectedValue(new ApiError('dateFrom is not a valid date', 400))
    const user = await openDashboard()

    await user.type(headerSearchBox(), 'jazz{Enter}')

    expect(await screen.findByRole('alert')).toHaveTextContent('dateFrom is not a valid date')
  })
})

describe('Filters card on the dashboard', () => {
  beforeEach(() => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, derby])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('applies venue, date range and price range from the Filters panel', async () => {
    vi.mocked(searchEvents).mockResolvedValue([hamlet])
    const user = await openDashboard()
    const form = filtersForm()

    const toggle = within(form).getByRole('button', { name: 'Filters' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.type(within(form).getByLabelText('Venue'), 'Prithvi')
    await user.type(within(form).getByLabelText('From date'), '2026-12-01')
    await user.type(within(form).getByLabelText('To date'), '2026-12-31')
    await user.type(within(form).getByLabelText('Min price (₹)'), '100')
    await user.type(within(form).getByLabelText('Max price (₹)'), '900')
    await user.click(within(form).getByRole('button', { name: 'Apply filters' }))

    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, {
      venue: 'Prithvi',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
      minPrice: 100,
      maxPrice: 900,
    })
  })

  it('opens already filled in when the address carries filters', async () => {
    vi.mocked(searchEvents).mockResolvedValue([hamlet])
    await openDashboard('/events?venue=Prithvi&maxPrice=900')
    const form = filtersForm()

    expect(within(form).getByRole('button', { name: 'Filters' })).toHaveAttribute('aria-expanded', 'true')
    expect(within(form).getByLabelText('Venue')).toHaveValue('Prithvi')
    expect(within(form).getByLabelText('Max price (₹)')).toHaveValue(900)
  })

  it('stops filters whose minimum price is above the maximum, without calling the server', async () => {
    const user = await openDashboard()
    const form = filtersForm()

    await user.click(within(form).getByRole('button', { name: 'Filters' }))
    await user.type(within(form).getByLabelText('Min price (₹)'), '900')
    await user.type(within(form).getByLabelText('Max price (₹)'), '100')
    await user.click(within(form).getByRole('button', { name: 'Apply filters' }))

    expect(within(form).getByText("Min price can't be more than max price")).toBeInTheDocument()
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('stops filters whose start date is after the end date, without calling the server', async () => {
    const user = await openDashboard()
    const form = filtersForm()

    await user.click(within(form).getByRole('button', { name: 'Filters' }))
    await user.type(within(form).getByLabelText('From date'), '2026-12-31')
    await user.type(within(form).getByLabelText('To date'), '2026-12-01')
    await user.click(within(form).getByRole('button', { name: 'Apply filters' }))

    expect(within(form).getByText("From date can't be after To date")).toBeInTheDocument()
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('says when nothing matches, and Clear filters resets everything, the header box included', async () => {
    vi.mocked(searchEvents).mockResolvedValue([])
    const user = await openDashboard()

    await user.type(headerSearchBox(), 'opera{Enter}')
    expect(await screen.findByText('No events match your search')).toBeInTheDocument()

    await user.click(within(screen.getByRole('main')).getAllByRole('button', { name: 'Clear filters' })[0])

    expect(await screen.findByRole('heading', { name: 'All upcoming events' })).toBeInTheDocument()
    expect(within(await eventList()).getAllByRole('article')).toHaveLength(3)
    expect(headerSearchBox()).toHaveValue('')
  })
})
