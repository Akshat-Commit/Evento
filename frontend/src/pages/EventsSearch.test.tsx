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

const openDashboard = async () => {
  renderRoute('/events', { session: userSession })
  await screen.findByRole('region', { name: 'Featured events' })
  return userEvent.setup()
}
const eventList = () => screen.findByRole('list', { name: 'Events' })
const searchForm = () => screen.getByRole('search', { name: 'Find events' })

describe('Events dashboard: search and filters', () => {
  beforeEach(() => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, derby])
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('searches by name and shows the matching events from the server', async () => {
    vi.mocked(searchEvents).mockResolvedValue([jazz])
    const user = await openDashboard()

    await user.type(within(searchForm()).getByRole('searchbox', { name: 'Search events' }), 'jazz')
    await user.click(within(searchForm()).getByRole('button', { name: 'Search' }))

    expect(searchEvents).toHaveBeenCalledWith(userSession.token, { name: 'jazz' })
    expect(await screen.findByRole('heading', { name: 'Search results' })).toBeInTheDocument()
    const cards = within(await eventList()).getAllByRole('article')
    expect(cards).toHaveLength(1)
    expect(cards[0]).toHaveAccessibleName('Jazz Under the Stars')
  })

  it('sends venue, date range and price range from the Filters panel', async () => {
    vi.mocked(searchEvents).mockResolvedValue([hamlet])
    const user = await openDashboard()
    const form = searchForm()

    const toggle = within(form).getByRole('button', { name: 'Filters' })
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    await user.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'true')

    await user.type(within(form).getByLabelText('Venue'), 'Prithvi')
    await user.type(within(form).getByLabelText('From date'), '2026-12-01')
    await user.type(within(form).getByLabelText('To date'), '2026-12-31')
    await user.type(within(form).getByLabelText('Min price (₹)'), '100')
    await user.type(within(form).getByLabelText('Max price (₹)'), '900')
    await user.click(within(form).getByRole('button', { name: 'Search' }))

    expect(searchEvents).toHaveBeenCalledWith(userSession.token, {
      venue: 'Prithvi',
      dateFrom: '2026-12-01',
      dateTo: '2026-12-31',
      minPrice: 100,
      maxPrice: 900,
    })
  })

  it('includes the chosen category tile in the search', async () => {
    vi.mocked(searchEvents).mockResolvedValue([hamlet])
    const user = await openDashboard()

    await user.click(within(screen.getByRole('group', { name: 'Explore events' })).getByRole('button', { name: 'Theatre' }))
    await user.type(within(searchForm()).getByRole('searchbox', { name: 'Search events' }), 'hamlet')
    await user.click(within(searchForm()).getByRole('button', { name: 'Search' }))

    expect(searchEvents).toHaveBeenLastCalledWith(userSession.token, { name: 'hamlet', category: 'theatre' })
  })

  it('stops a search whose minimum price is above its maximum, without calling the server', async () => {
    const user = await openDashboard()
    const form = searchForm()

    await user.click(within(form).getByRole('button', { name: 'Filters' }))
    await user.type(within(form).getByLabelText('Min price (₹)'), '900')
    await user.type(within(form).getByLabelText('Max price (₹)'), '100')
    await user.click(within(form).getByRole('button', { name: 'Search' }))

    expect(within(form).getByText("Min price can't be more than max price")).toBeInTheDocument()
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('stops a search whose start date is after its end date, without calling the server', async () => {
    const user = await openDashboard()
    const form = searchForm()

    await user.click(within(form).getByRole('button', { name: 'Filters' }))
    await user.type(within(form).getByLabelText('From date'), '2026-12-31')
    await user.type(within(form).getByLabelText('To date'), '2026-12-01')
    await user.click(within(form).getByRole('button', { name: 'Search' }))

    expect(within(form).getByText("From date can't be after To date")).toBeInTheDocument()
    expect(searchEvents).not.toHaveBeenCalled()
  })

  it('says when nothing matches, and Clear filters brings back all upcoming events', async () => {
    vi.mocked(searchEvents).mockResolvedValue([])
    const user = await openDashboard()

    await user.type(within(searchForm()).getByRole('searchbox', { name: 'Search events' }), 'opera')
    await user.click(within(searchForm()).getByRole('button', { name: 'Search' }))
    expect(await screen.findByText('No events match your search')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Clear filters' })[0])

    expect(await screen.findByRole('heading', { name: 'All upcoming events' })).toBeInTheDocument()
    expect(within(await eventList()).getAllByRole('article')).toHaveLength(3)
    expect(within(searchForm()).getByRole('searchbox', { name: 'Search events' })).toHaveValue('')
  })

  it("shows the server's message when a search fails", async () => {
    vi.mocked(searchEvents).mockRejectedValue(new ApiError('dateFrom is not a valid date', 400))
    const user = await openDashboard()

    await user.type(within(searchForm()).getByRole('searchbox', { name: 'Search events' }), 'jazz')
    await user.click(within(searchForm()).getByRole('button', { name: 'Search' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('dateFrom is not a valid date')
  })
})
