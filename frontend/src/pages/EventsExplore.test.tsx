import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { listUpcomingEvents, searchEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

/** Builds an upcoming event with a poster (only poster events are featured); the API returns them soonest first. */
function makeEvent(id: number, name: string, category: EventSummary['category'], day: number): EventSummary {
  return {
    id,
    code: `EV-${id}`,
    name,
    venue: `${name} Venue`,
    category,
    date: `2026-12-${String(day).padStart(2, '0')}T14:30:00.000Z`,
    ticketPrice: 1000 + id,
    seatsAvailable: 20,
    posterUrl: `/posters/ev-${id}.webp`,
  }
}

const jazz = makeEvent(1, 'Jazz Under the Stars', 'concert', 20)
const hamlet = makeEvent(2, 'Hamlet Tonight', 'theatre', 22)
const devSummit = makeEvent(3, 'Dev Summit', 'conference', 24)

const openDashboard = () => renderRoute('/events', { session: userSession })
const spotlight = () => screen.findByRole('region', { name: 'Featured events' })
const eventList = () => screen.findByRole('list', { name: 'Events' })

describe('Events dashboard: spotlight', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('features the soonest event first, with its date, venue and price', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()

    const featured = await spotlight()
    expect(within(featured).getByRole('heading', { name: 'Jazz Under the Stars' })).toBeInTheDocument()
    expect(within(featured).getByText('Jazz Under the Stars Venue')).toBeInTheDocument()
    expect(within(featured).getByText(/Sun, 20 Dec, 2026/)).toBeInTheDocument()
    expect(within(featured).getByText('₹1,001')).toBeInTheDocument()
  })

  it('moves to the next and previous featured event with the arrow buttons', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()
    const user = userEvent.setup()
    const featured = await spotlight()

    await user.click(within(featured).getByRole('button', { name: 'Next event' }))
    expect(within(featured).getByRole('heading', { name: 'Hamlet Tonight' })).toBeInTheDocument()

    await user.click(within(featured).getByRole('button', { name: 'Previous event' }))
    expect(within(featured).getByRole('heading', { name: 'Jazz Under the Stars' })).toBeInTheDocument()
  })

  it('wraps around: Previous on the first event shows the last one', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()
    const featured = await spotlight()

    await userEvent.setup().click(within(featured).getByRole('button', { name: 'Previous event' }))

    expect(within(featured).getByRole('heading', { name: 'Dev Summit' })).toBeInTheDocument()
  })

  it('jumps straight to an event with its dot, and marks that dot as current', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()
    const featured = await spotlight()

    const third = within(featured).getByRole('button', { name: 'Show event 3 of 3' })
    await userEvent.setup().click(third)

    expect(within(featured).getByRole('heading', { name: 'Dev Summit' })).toBeInTheDocument()
    expect(third).toHaveAttribute('aria-current', 'true')
  })

  it('features at most the next 5 events', async () => {
    const seven = Array.from({ length: 7 }, (_, i) => makeEvent(i + 1, `Event ${i + 1}`, 'sports', 10 + i))
    vi.mocked(listUpcomingEvents).mockResolvedValue(seven)
    openDashboard()
    const featured = await spotlight()

    expect(within(featured).getAllByRole('button', { name: /^Show event \d of 5$/ })).toHaveLength(5)
  })

  it('hides the arrows and dots when only one event is featured', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz])
    openDashboard()
    const featured = await spotlight()

    expect(within(featured).queryByRole('button', { name: 'Next event' })).not.toBeInTheDocument()
    expect(within(featured).queryByRole('button', { name: /Show event/ })).not.toBeInTheDocument()
  })

  it('shows no spotlight when there are no upcoming events', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([])
    openDashboard()

    await screen.findByText('No upcoming events yet')
    expect(screen.queryByRole('region', { name: 'Featured events' })).not.toBeInTheDocument()
  })
})

describe('Events dashboard: explore by category', () => {
  beforeEach(() => {
    // A fake server search over the three events: only the category filter matters here.
    vi.mocked(searchEvents).mockImplementation(async (_token, filters) =>
      [jazz, hamlet, devSummit].filter((event) => !filters.category || event.category === filters.category),
    )
  })

  afterEach(() => {
    vi.resetAllMocks()
  })

  it('offers a tile for each of the four categories', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()

    const explore = await screen.findByRole('group', { name: 'Explore events' })
    for (const name of ['Concert', 'Conference', 'Sports', 'Theatre']) {
      expect(within(explore).getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('shows only that category when a tile is chosen, and everything again when it is chosen twice', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()
    const user = userEvent.setup()
    const explore = await screen.findByRole('group', { name: 'Explore events' })
    const theatre = within(explore).getByRole('button', { name: 'Theatre' })

    await user.click(theatre)
    expect(theatre).toHaveAttribute('aria-pressed', 'true')
    expect(within(await eventList()).getAllByRole('article')).toHaveLength(1)
    expect(within(await eventList()).getByRole('article', { name: 'Hamlet Tonight' })).toBeInTheDocument()

    await user.click(theatre)
    expect(theatre).toHaveAttribute('aria-pressed', 'false')
    expect(within(await eventList()).getAllByRole('article')).toHaveLength(3)
  })

  it('says so, and offers to show everything, when a category has no upcoming events', async () => {
    vi.mocked(listUpcomingEvents).mockResolvedValue([jazz, hamlet, devSummit])
    openDashboard()
    const user = userEvent.setup()
    const explore = await screen.findByRole('group', { name: 'Explore events' })

    await user.click(within(explore).getByRole('button', { name: 'Sports' }))
    expect(screen.getByText('No sports events coming up')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show all events' }))
    expect(within(await eventList()).getAllByRole('article')).toHaveLength(3)
  })
})
