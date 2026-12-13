import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { deleteEvent, listUpcomingEvents, type EventSummary } from '../api/events'
import { adminSession, renderRoute } from '../test/renderRoute'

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
}
const bigB: EventSummary = { ...demoPlay, id: 5, code: 'BIG-B', name: 'BIG b', venue: 'Sheraton' }

const openAdmin = async (events: EventSummary[]) => {
  vi.mocked(listUpcomingEvents).mockResolvedValue(events)
  renderRoute('/admin', { session: adminSession })
  await screen.findByRole('table', { name: 'Events' })
  return userEvent.setup()
}
const table = () => screen.getByRole('table', { name: 'Events' })
const confirmDialog = (name: string) => screen.getByRole('dialog', { name: `Delete ${name}?` })

describe('Admin: delete an event', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('asks first, with the safe choice focused, and says it cannot be undone', async () => {
    const user = await openAdmin([demoPlay])

    await user.click(within(table()).getByRole('button', { name: 'Delete Demo Play' }))

    const dialog = confirmDialog('Demo Play')
    expect(dialog).toHaveTextContent('This cannot be undone.')
    expect(within(dialog).getByRole('button', { name: 'Keep event' })).toHaveFocus()
    expect(deleteEvent).not.toHaveBeenCalled()
  })

  it('deletes after confirming: the row goes, a toast confirms, and focus moves to the page heading', async () => {
    vi.mocked(deleteEvent).mockResolvedValue(undefined)
    const user = await openAdmin([demoPlay, bigB])

    await user.click(within(table()).getByRole('button', { name: 'Delete BIG b' }))
    await user.click(within(confirmDialog('BIG b')).getByRole('button', { name: 'Delete event' }))

    expect(deleteEvent).toHaveBeenCalledWith(adminSession.token, bigB.id)
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted BIG b.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(within(table()).queryByRole('row', { name: /BIG b/ })).not.toBeInTheDocument()
    expect(within(table()).getByRole('row', { name: /Demo Play/ })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Manage events' })).toHaveFocus()
  })

  it('keeps the event with Keep event, and gives focus back to its Delete button', async () => {
    const user = await openAdmin([demoPlay])
    const deleteButton = within(table()).getByRole('button', { name: 'Delete Demo Play' })

    await user.click(deleteButton)
    await user.click(within(confirmDialog('Demo Play')).getByRole('button', { name: 'Keep event' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(deleteEvent).not.toHaveBeenCalled()
    expect(deleteButton).toHaveFocus()
  })

  it('stays open while the delete is on its way, then closes when it is done', async () => {
    let finish: () => void = () => {}
    vi.mocked(deleteEvent).mockReturnValue(new Promise<void>((resolve) => (finish = resolve)))
    const user = await openAdmin([demoPlay])

    await user.click(within(table()).getByRole('button', { name: 'Delete Demo Play' }))
    await user.click(within(confirmDialog('Demo Play')).getByRole('button', { name: 'Delete event' }))
    await user.keyboard('{Escape}')

    expect(confirmDialog('Demo Play')).toBeInTheDocument()
    finish()
    expect(await screen.findByRole('status')).toHaveTextContent('Deleted Demo Play.')
  })

  it('marks a show that is on right now as Live now in its row', async () => {
    // The test clock is 1 Dec 2026, 9:00 UTC; this show began at 8:00.
    await openAdmin([{ ...demoPlay, date: '2026-12-01T08:00:00.000Z' }, bigB])

    expect(within(within(table()).getByRole('row', { name: /Demo Play/ })).getByText('Live now')).toBeInTheDocument()
    expect(within(within(table()).getByRole('row', { name: /BIG b/ })).queryByText('Live now')).not.toBeInTheDocument()
  })

  it("shows the server's reason when it refuses, and keeps the event listed", async () => {
    vi.mocked(deleteEvent).mockRejectedValue(new ApiError('Event has confirmed bookings', 409))
    const user = await openAdmin([demoPlay])

    await user.click(within(table()).getByRole('button', { name: 'Delete Demo Play' }))
    await user.click(within(confirmDialog('Demo Play')).getByRole('button', { name: 'Delete event' }))

    expect(await within(confirmDialog('Demo Play')).findByRole('alert')).toHaveTextContent('Event has confirmed bookings')
    expect(within(table()).getByRole('row', { name: /Demo Play/ })).toBeInTheDocument()
  })
})
