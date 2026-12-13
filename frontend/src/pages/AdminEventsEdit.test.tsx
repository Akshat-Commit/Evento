import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/client'
import { addSeats, listUpcomingEvents, updateEvent, type EventSummary } from '../api/events'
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
  posterUrl: '/posters/demo-play.webp',
}

const openAdmin = async () => {
  vi.mocked(listUpcomingEvents).mockResolvedValue([demoPlay])
  renderRoute('/admin', { session: adminSession })
  await screen.findByRole('table', { name: 'Events' })
  return userEvent.setup()
}
/** After a change the page may fetch the list again; it then returns the saved event. */
const listReturns = (event: EventSummary) => vi.mocked(listUpcomingEvents).mockResolvedValue([event])
const row = (name: string) => within(screen.getByRole('table', { name: 'Events' })).getByRole('row', { name: new RegExp(name) })
const form = () => within(screen.getByRole('dialog', { name: 'Edit Demo Play' }))

describe('Admin: edit an event', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('opens the form filled in with the event, without a seats field', async () => {
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))

    expect(form().getByLabelText('Code')).toHaveValue('DEMO-2')
    expect(form().getByLabelText('Name')).toHaveValue('Demo Play')
    expect(form().getByLabelText('Venue')).toHaveValue('Town Hall')
    expect(form().getByLabelText('Category')).toHaveValue('theatre')
    expect(form().getByLabelText('Date')).toHaveValue('2027-04-01')
    expect(form().getByLabelText('Time')).toHaveValue('18:00')
    expect(form().getByLabelText('Ticket price (₹)')).toHaveValue(150)
    expect(form().getByLabelText('Poster URL (optional)')).toHaveValue('/posters/demo-play.webp')
    expect(form().queryByLabelText('Seats')).not.toBeInTheDocument()
  })

  it('sends only the fields that changed, then shows the saved event', async () => {
    const gala = { ...demoPlay, name: 'Winter Gala', ticketPrice: 200 }
    vi.mocked(updateEvent).mockResolvedValue(gala)
    const user = await openAdmin()
    listReturns(gala)

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    await user.clear(form().getByLabelText('Name'))
    await user.type(form().getByLabelText('Name'), 'Winter Gala')
    await user.clear(form().getByLabelText('Ticket price (₹)'))
    await user.type(form().getByLabelText('Ticket price (₹)'), '200')
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(updateEvent).toHaveBeenCalledWith(adminSession.token, demoPlay.id, { name: 'Winter Gala', ticketPrice: 200 })
    expect(await screen.findByRole('status')).toHaveTextContent('Saved Winter Gala.')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(await within(row('Winter Gala')).findByText('₹200')).toBeInTheDocument()
  })

  it('does not touch the start time when only the name changes, even if it has seconds', async () => {
    const withSeconds = { ...demoPlay, date: '2027-04-01T18:00:30.000Z' }
    vi.mocked(listUpcomingEvents).mockResolvedValue([withSeconds])
    vi.mocked(updateEvent).mockResolvedValue({ ...withSeconds, name: 'Winter Gala' })
    renderRoute('/admin', { session: adminSession })
    await screen.findByRole('table', { name: 'Events' })
    const user = userEvent.setup()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    await user.clear(form().getByLabelText('Name'))
    await user.type(form().getByLabelText('Name'), 'Winter Gala')
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(updateEvent).toHaveBeenCalledWith(adminSession.token, demoPlay.id, { name: 'Winter Gala' })
  })

  it('removes the poster when its field is emptied', async () => {
    vi.mocked(updateEvent).mockResolvedValue({ ...demoPlay, posterUrl: null })
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    await user.clear(form().getByLabelText('Poster URL (optional)'))
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(updateEvent).toHaveBeenCalledWith(adminSession.token, demoPlay.id, { posterUrl: null })
  })

  it('just closes when nothing was changed, without calling the server', async () => {
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(updateEvent).not.toHaveBeenCalled()
  })

  it("shows the server's reason, such as a taken code, and keeps the form open", async () => {
    vi.mocked(updateEvent).mockRejectedValue(new ApiError('Event code already exists', 409))
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    await user.clear(form().getByLabelText('Code'))
    await user.type(form().getByLabelText('Code'), 'FEST-2027')
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(await form().findByRole('alert')).toHaveTextContent('Event code already exists')
    expect(form().getByLabelText('Code')).toHaveValue('FEST-2027')
  })
})

describe('Admin: add seats', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  it('adds seats to an event and shows the new count', async () => {
    const more = { ...demoPlay, seatsAvailable: 24 }
    vi.mocked(addSeats).mockResolvedValue(more)
    const user = await openAdmin()
    listReturns(more)

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Add seats to Demo Play' }))
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '10')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(addSeats).toHaveBeenCalledWith(adminSession.token, demoPlay.id, 10)
    expect(await screen.findByRole('status')).toHaveTextContent('Added 10 seats to Demo Play.')
    expect(await within(row('Demo Play')).findByText('24')).toBeInTheDocument()
  })

  it('asks for a whole number of 1 or more before calling the server', async () => {
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Add seats to Demo Play' }))
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '0')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByLabelText('Seats to add to Demo Play')).toHaveAccessibleDescription(
      'Seats to add must be a whole number of 1 or more',
    )
    expect(addSeats).not.toHaveBeenCalled()
  })

  it('keeps the Add seats form while the seats are being added: Cancel and Escape wait', async () => {
    let finish: (event: EventSummary) => void = () => {}
    vi.mocked(addSeats).mockReturnValue(new Promise((resolve) => (finish = resolve)))
    const user = await openAdmin()
    listReturns({ ...demoPlay, seatsAvailable: 24 })

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Add seats to Demo Play' }))
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '10')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(within(row('Demo Play')).getByRole('button', { name: 'Cancel' })).toBeDisabled()
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '{Escape}')
    expect(screen.getByLabelText('Seats to add to Demo Play')).toBeInTheDocument()
    finish({ ...demoPlay, seatsAvailable: 24 })
    expect(await screen.findByRole('status')).toHaveTextContent('Added 10 seats to Demo Play.')
  })

  it('gives focus back to the Add seats button after adding, cancelling or pressing Escape', async () => {
    vi.mocked(addSeats).mockResolvedValue({ ...demoPlay, seatsAvailable: 24 })
    const user = await openAdmin()
    const addSeatsButton = () => within(row('Demo Play')).getByRole('button', { name: 'Add seats to Demo Play' })

    await user.click(addSeatsButton())
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(addSeatsButton()).toHaveFocus()

    await user.click(addSeatsButton())
    await user.keyboard('{Escape}')
    expect(addSeatsButton()).toHaveFocus()

    await user.click(addSeatsButton())
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '10')
    await user.click(screen.getByRole('button', { name: 'Add' }))
    await within(row('Demo Play')).findByText('24')
    expect(addSeatsButton()).toHaveFocus()
  })

  it("shows the server's reason when adding seats is refused", async () => {
    vi.mocked(addSeats).mockRejectedValue(new ApiError('Seats must be at most 100000', 400))
    const user = await openAdmin()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Add seats to Demo Play' }))
    await user.type(screen.getByLabelText('Seats to add to Demo Play'), '999999')
    await user.click(screen.getByRole('button', { name: 'Add' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Seats must be at most 100000')
  })

  it('fills in the About text, and sends a changed one or null when it is emptied', async () => {
    const withAbout = { ...demoPlay, description: 'A one-act comedy.' }
    vi.mocked(listUpcomingEvents).mockResolvedValue([withAbout])
    vi.mocked(updateEvent).mockResolvedValue({ ...withAbout, description: null })
    renderRoute('/admin', { session: adminSession })
    await screen.findByRole('table', { name: 'Events' })
    const user = userEvent.setup()

    await user.click(within(row('Demo Play')).getByRole('button', { name: 'Edit Demo Play' }))
    expect(form().getByLabelText('About (optional)')).toHaveValue('A one-act comedy.')
    await user.clear(form().getByLabelText('About (optional)'))
    await user.click(form().getByRole('button', { name: 'Save changes' }))

    expect(updateEvent).toHaveBeenCalledWith(adminSession.token, demoPlay.id, { description: null })
  })
})
