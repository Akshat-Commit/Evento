import { useEffect, useRef, useState } from 'react'
import { createEvent, listUpcomingEvents, type EventSummary, type NewEvent } from '../api/events'
import { useAuth } from '../auth/useAuth'
import EventFormDialog from '../admin/EventFormDialog'
import { formatEventDate, formatEventTime, formatPrice } from '../events/format'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)

const primaryButtonClass =
  'h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover'

/**
 * "Manage events" (admins only): the upcoming events in a table, and a New event form.
 * The API lists upcoming events only, so past events do not appear here.
 */
export default function AdminEventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  /** Bumped on retry and after each change, to fetch the list again. */
  const [reload, setReload] = useState(0)
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const newEventButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let current = true
    listUpcomingEvents(token).then(
      (events) => current && setState({ status: 'ready', events }),
      (error: unknown) => current && setState({ status: 'error', message: messageOf(error, 'Could not load events.') }),
    )
    return () => {
      current = false
    }
  }, [token, reload])

  const retry = () => {
    setState({ status: 'loading' })
    setReload((n) => n + 1)
  }

  const closeCreate = () => {
    setCreating(false)
    newEventButton.current?.focus()
  }

  const create = async (input: NewEvent) => {
    const event = await createEvent(token, input)
    closeCreate()
    setNotice(`Created ${event.name}.`)
    setReload((n) => n + 1)
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-lg px-md py-xl sm:px-lg">
      <div className="flex flex-wrap items-end justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">Admin</p>
          <h1 className="text-headline font-semibold text-primary">Manage events</h1>
        </div>
        <button ref={newEventButton} type="button" onClick={() => setCreating(true)} className={primaryButtonClass}>
          New event
        </button>
      </div>

      {notice && (
        <p role="status" className="rounded-md bg-success-soft p-md text-body text-success">
          {notice}
        </p>
      )}

      {state.status === 'loading' && <p className="py-xl text-center text-body text-ink-muted">Loading events…</p>}

      {state.status === 'error' && (
        <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md rounded-lg bg-danger-soft p-lg text-center">
          <p role="alert" className="text-body text-danger">
            {state.message}
          </p>
          <button type="button" onClick={retry} className={primaryButtonClass}>
            Try again
          </button>
        </div>
      )}

      {state.status === 'ready' && state.events.length === 0 && (
        <p className="rounded-lg bg-pearl-white p-lg text-center text-body text-ink-muted shadow-card">
          No upcoming events. Create one with New event.
        </p>
      )}

      {state.status === 'ready' && state.events.length > 0 && (
        <div className="overflow-x-auto rounded-lg bg-pearl-white shadow-card">
          <table aria-label="Events" className="w-full min-w-[40rem] text-left">
            <thead>
              <tr className="border-b border-pearl-soft text-caption font-medium text-ink-muted">
                <th scope="col" className="px-lg py-md">Code</th>
                <th scope="col" className="px-lg py-md">Event</th>
                <th scope="col" className="px-lg py-md">Date and time</th>
                <th scope="col" className="px-lg py-md text-right">Price</th>
                <th scope="col" className="px-lg py-md text-right">Seats left</th>
              </tr>
            </thead>
            <tbody>
              {state.events.map((event) => (
                <tr key={event.id} className="border-b border-pearl-soft last:border-b-0">
                  <td className="font-numeric px-lg py-md text-label text-ink-muted">{event.code}</td>
                  <td className="px-lg py-md">
                    <span className="block text-label font-semibold text-primary">{event.name}</span>
                    <span className="block text-caption text-ink-muted">{event.venue}</span>
                  </td>
                  <td className="px-lg py-md text-label text-primary">{`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}</td>
                  <td className="font-numeric px-lg py-md text-right text-label text-primary">{formatPrice(event.ticketPrice)}</td>
                  <td className="font-numeric px-lg py-md text-right text-label text-primary">{event.seatsAvailable}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {creating && <EventFormDialog title="New event" submitLabel="Create event" onSubmit={create} onClose={closeCreate} />}
    </main>
  )
}
