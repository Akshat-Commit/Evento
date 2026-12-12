import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { listUpcomingEvents, type EventSummary } from '../api/events'
import { renderRoute, userSession } from '../test/renderRoute'

vi.mock('../api/events')

const summerFest: EventSummary = {
  id: 1,
  code: 'FEST-2027',
  name: 'Summer Music Fest',
  venue: 'Indore, MP',
  category: 'concert',
  date: '2027-05-24T10:30:00.000Z',
  ticketPrice: 1499,
  seatsAvailable: 500,
  posterUrl: '/posters/summer-music-fest.webp',
}

const rockNight: EventSummary = {
  id: 2,
  code: 'ROCK-2027',
  name: 'The Indie Rock Night',
  venue: 'Phoenix Arena, Indore',
  category: 'concert',
  date: '2027-05-27T13:30:00.000Z',
  ticketPrice: 999,
  seatsAvailable: 300,
  posterUrl: '/posters/indie-rock-night.webp',
}

const techTalk: EventSummary = {
  id: 3,
  code: 'TALK-2027',
  name: 'Design Systems Day',
  venue: 'Expo Hall',
  category: 'conference',
  date: '2027-06-02T04:30:00.000Z',
  ticketPrice: 500,
  seatsAvailable: 80,
  posterUrl: null,
}

describe('Event posters on the dashboard', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  const openDashboard = async (events: EventSummary[]) => {
    vi.mocked(listUpcomingEvents).mockResolvedValue(events)
    renderRoute('/events', { session: userSession })
    return screen.findByRole('list', { name: 'Events' })
  }
  const spotlight = () => screen.getByRole('region', { name: 'Featured events' })

  it("shows each event card's poster, described for screen readers", async () => {
    await openDashboard([summerFest, rockNight])

    const card = screen.getByRole('article', { name: 'Summer Music Fest' })
    const poster = within(card).getByRole('img', { name: 'Poster for Summer Music Fest' })
    expect(poster).toHaveAttribute('src', '/posters/summer-music-fest.webp')
  })

  it('gives an event without a poster a decorative stand-in instead of a broken image', async () => {
    await openDashboard([techTalk])

    const card = screen.getByRole('article', { name: 'Design Systems Day' })
    expect(within(card).queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows the featured event poster in the spotlight, and the next one when moving on', async () => {
    const user = userEvent.setup()
    await openDashboard([summerFest, rockNight])

    expect(within(spotlight()).getByRole('img', { name: 'Poster for Summer Music Fest' })).toHaveAttribute(
      'src',
      '/posters/summer-music-fest.webp',
    )

    await user.click(within(spotlight()).getByRole('button', { name: 'Next event' }))

    expect(within(spotlight()).getByRole('img', { name: 'Poster for The Indie Rock Night' })).toHaveAttribute(
      'src',
      '/posters/indie-rock-night.webp',
    )
  })

  it('features only events that have a poster; the others still appear as cards', async () => {
    await openDashboard([techTalk, summerFest])

    expect(within(spotlight()).getByRole('heading', { name: 'Summer Music Fest' })).toBeInTheDocument()
    expect(within(spotlight()).queryByRole('heading', { name: 'Design Systems Day' })).not.toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Design Systems Day' })).toBeInTheDocument()
  })

  it('shows no spotlight when no upcoming event has a poster', async () => {
    await openDashboard([techTalk])

    expect(screen.queryByRole('region', { name: 'Featured events' })).not.toBeInTheDocument()
  })

  it('does not offer booking in the spotlight for a featured event that has already started', async () => {
    // The test clock is 1 Dec 2026, 9:00 UTC (src/test/setup.ts); this event began the evening before.
    const startedGig = { ...summerFest, id: 9, name: 'Last Night Live', date: '2026-11-30T18:00:00.000Z' }
    vi.mocked(listUpcomingEvents).mockResolvedValue([startedGig])
    renderRoute('/events', { session: userSession })

    const button = await within(await screen.findByRole('region', { name: 'Featured events' })).findByRole('button', {
      name: 'Started',
    })
    expect(button).toBeDisabled()
  })
})
