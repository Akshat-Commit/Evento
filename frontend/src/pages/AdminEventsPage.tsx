import { useEffect, useRef, useState } from 'react'
import {
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  updateEvent,
  type EventChanges,
  type EventSummary,
  type NewEvent,
} from '../api/events'
import { useAuth } from '../auth/useAuth'
import DeleteEventDialog from '../admin/DeleteEventDialog'
import EventFormDialog from '../admin/EventFormDialog'
import SeatsAdder from '../admin/SeatsAdder'
import Button from '../components/Button'
import { LoadingPlaceholder, SkeletonBlock } from '../components/Skeleton'
import { useToast } from '../components/useToast'
import { isLive } from '../events/availability'
import { formatEventDate, formatEventTime, formatPrice } from '../events/format'
import LiveBadge from '../events/LiveBadge'
import { useNow } from '../events/useNow'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; events: EventSummary[] }

/** Which dialog is open: the empty form, the form for one event, or the delete confirmation. */
type Dialog = { mode: 'create' } | { mode: 'edit'; event: EventSummary } | { mode: 'delete'; event: EventSummary } | null

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)


/**
 * "Manage events" (admins only): the upcoming events in a table, with New event, Edit, Add seats and Delete.
 * The API lists live and upcoming events, so events that are over do not appear here; a live show is marked "Live now".
 */
export default function AdminEventsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  /** Bumped on retry and after creating, to fetch the list again. */
  const [reload, setReload] = useState(0)
  const [dialog, setDialog] = useState<Dialog>(null)
  /** The event whose row shows the Add seats form. */
  const [addingTo, setAddingTo] = useState<number | null>(null)
  const { show } = useToast()
  const now = useNow()
  /** The button that opened the dialog, to give focus back when it closes. */
  const opener = useRef<HTMLElement | null>(null)
  /** After a delete the row (and its button) is gone, so focus moves to the page heading. */
  const heading = useRef<HTMLHeadingElement>(null)
  /** Each row's Add seats button, so focus can return to it when the inline form closes. */
  const addSeatsButtons = useRef(new Map<number, HTMLButtonElement>())
  const refocusAddSeats = useRef<number | null>(null)
  useEffect(() => {
    if (refocusAddSeats.current === null) return
    addSeatsButtons.current.get(refocusAddSeats.current)?.focus()
    refocusAddSeats.current = null
  })

  const closeSeatsAdder = (eventId: number) => {
    setAddingTo(null)
    refocusAddSeats.current = eventId
  }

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

  const openDialog = (next: Dialog) => {
    opener.current = document.activeElement as HTMLElement | null
    setDialog(next)
  }

  const closeDialog = () => {
    setDialog(null)
    opener.current?.focus()
  }

  /** Puts the saved version of an event in its row. */
  const replace = (saved: EventSummary) =>
    setState((current) =>
      current.status === 'ready'
        ? { status: 'ready', events: current.events.map((event) => (event.id === saved.id ? saved : event)) }
        : current,
    )

  const create = async (input: NewEvent) => {
    const event = await createEvent(token, input)
    closeDialog()
    show(`Created ${event.name}.`)
    setReload((n) => n + 1)
  }

  const update = (eventId: number) => async (changes: EventChanges) => {
    const event = await updateEvent(token, eventId, changes)
    closeDialog()
    replace(event)
    show(`Saved ${event.name}.`)
  }

  const remove = (deleted: EventSummary) => async () => {
    await deleteEvent(token, deleted.id)
    setDialog(null)
    setState((current) =>
      current.status === 'ready'
        ? { status: 'ready', events: current.events.filter((event) => event.id !== deleted.id) }
        : current,
    )
    heading.current?.focus()
    show(`Deleted ${deleted.name}.`)
  }

  const seatsAdded = (event: EventSummary, seats: number) => {
    closeSeatsAdder(event.id)
    replace(event)
    show(`Added ${seats} ${seats === 1 ? 'seat' : 'seats'} to ${event.name}.`)
  }

  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-col gap-lg px-md py-xl sm:px-lg">
      <div className="flex flex-wrap items-end justify-between gap-md">
        <div className="flex flex-col gap-xs">
          <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">Admin</p>
          <h1 ref={heading} tabIndex={-1} className="text-headline font-semibold text-primary focus:outline-none">
            Manage events
          </h1>
        </div>
        <Button onClick={() => openDialog({ mode: 'create' })}>
          New event
        </Button>
      </div>

      {state.status === 'loading' && (
        <LoadingPlaceholder label="Loading events…" className="flex flex-col rounded-lg bg-pearl-white shadow-card">
          {[0, 1, 2, 3].map((row) => (
            <div key={row} className="flex items-center gap-lg border-b border-pearl-soft px-lg py-md last:border-b-0">
              <SkeletonBlock className="h-4 w-20" />
              <div className="flex flex-1 flex-col gap-xs">
                <SkeletonBlock className="h-4 w-40" />
                <SkeletonBlock className="h-3 w-28" />
              </div>
              <SkeletonBlock className="hidden h-4 w-36 sm:block" />
              <SkeletonBlock className="h-11 w-36 rounded-md" />
            </div>
          ))}
        </LoadingPlaceholder>
      )}

      {state.status === 'error' && (
        <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md rounded-lg bg-danger-soft p-lg text-center">
          <p role="alert" className="text-body text-danger">
            {state.message}
          </p>
          <Button onClick={retry}>
            Try again
          </Button>
        </div>
      )}

      {state.status === 'ready' && state.events.length === 0 && (
        <p className="rounded-lg bg-pearl-white p-lg text-center text-body text-ink-muted shadow-card">
          No upcoming events. Create one with New event.
        </p>
      )}

      {state.status === 'ready' && state.events.length > 0 && (
        <div className="overflow-x-auto rounded-lg bg-pearl-white shadow-card">
          <table aria-label="Events" className="w-full min-w-[56rem] text-left">
            <thead>
              <tr className="border-b border-pearl-soft text-caption font-medium text-ink-muted">
                <th scope="col" className="px-lg py-md">Code</th>
                <th scope="col" className="px-lg py-md">Event</th>
                <th scope="col" className="px-lg py-md">Date and time</th>
                <th scope="col" className="px-lg py-md text-right">Price</th>
                <th scope="col" className="px-lg py-md text-right">Seats left</th>
                <th scope="col" className="px-lg py-md text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {state.events.map((event) => (
                <tr key={event.id} className="border-b border-pearl-soft align-top last:border-b-0">
                  <td className="font-numeric px-lg py-md text-label text-ink-muted">{event.code}</td>
                  <td className="px-lg py-md">
                    <span className="block text-label font-semibold text-primary">{event.name}</span>
                    <span className="block text-caption text-ink-muted">{event.venue}</span>
                    {isLive(event.date, now) && (
                      <span className="mt-xs inline-block">
                        <LiveBadge />
                      </span>
                    )}
                  </td>
                  <td className="px-lg py-md text-label text-primary">{`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}</td>
                  <td className="font-numeric px-lg py-md text-right text-label text-primary">{formatPrice(event.ticketPrice)}</td>
                  <td className="font-numeric px-lg py-md text-right text-label text-primary">{event.seatsAvailable}</td>
                  <td className="px-lg py-sm">
                    {addingTo === event.id ? (
                      <SeatsAdder event={event} token={token} onAdded={seatsAdded} onCancel={() => closeSeatsAdder(event.id)} />
                    ) : (
                      <div className="flex justify-end gap-xs">
                        <Button
                          variant="secondary"
                          aria-label={`Edit ${event.name}`}
                          onClick={() => openDialog({ mode: 'edit', event })}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="secondary"
                          ref={(button) => {
                            if (button) addSeatsButtons.current.set(event.id, button)
                            else addSeatsButtons.current.delete(event.id)
                          }}
                          aria-label={`Add seats to ${event.name}`}
                          onClick={() => setAddingTo(event.id)}
                        >
                          Add seats
                        </Button>
                        <Button
                          variant="ghost"
                          aria-label={`Delete ${event.name}`}
                          onClick={() => openDialog({ mode: 'delete', event })}
                          className="text-danger hover:bg-danger-soft"
                        >
                          Delete
                        </Button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialog?.mode === 'create' && <EventFormDialog mode="create" onSubmit={create} onClose={closeDialog} />}
      {dialog?.mode === 'edit' && (
        <EventFormDialog mode="edit" event={dialog.event} onSubmit={update(dialog.event.id)} onClose={closeDialog} />
      )}
      {dialog?.mode === 'delete' && (
        <DeleteEventDialog event={dialog.event} onConfirm={remove(dialog.event)} onClose={closeDialog} />
      )}
    </main>
  )
}
