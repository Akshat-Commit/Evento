import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { BOOKING_CANCELLED, BOOKING_CONFIRMED, cancelBooking, listMyBookings, type MyBooking } from '../api/bookings'
import { useAuth } from '../auth/useAuth'
import { formatEventDate, formatEventTime, formatPrice } from '../events/format'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; bookings: MyBooking[] }

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)
const ticketsLabel = (count: number) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`

const primaryButtonClass =
  'h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover disabled:cursor-wait disabled:opacity-70'
const secondaryButtonClass =
  'h-11 rounded-md border border-pearl-soft bg-pearl-white px-4 text-label font-medium text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft'

/** Cancelling is allowed only for a confirmed booking whose event has not started (the server checks too). */
const canCancel = (booking: MyBooking, now = Date.now()) =>
  booking.status === BOOKING_CONFIRMED && new Date(booking.event.date).getTime() > now

function StatusBadge({ status }: { status: string }) {
  const cancelled = status === BOOKING_CANCELLED
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-caption font-medium ${
        cancelled ? 'bg-pearl-soft text-ink-muted' : 'bg-success-soft text-success'
      }`}
    >
      {cancelled ? 'Cancelled' : 'Confirmed'}
    </span>
  )
}

interface BookingCardProps {
  booking: MyBooking
  token: string
  onCancelled: (booking: MyBooking) => void
}

/** One booking, ticket-like: the event on the left, tickets and total on the right, Cancel when allowed. */
function BookingCard({ booking, token, onCancelled }: BookingCardProps) {
  const titleId = useId()
  const [confirming, setConfirming] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { event } = booking

  // The buttons swap in and out as the user answers, so focus is moved on purpose after each step:
  // to Keep booking when asked, back to Cancel booking when kept, to the card once it is cancelled.
  const card = useRef<HTMLElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const keepButton = useRef<HTMLButtonElement>(null)
  const focusNext = useRef<RefObject<HTMLElement | null> | null>(null)
  useEffect(() => {
    focusNext.current?.current?.focus()
    focusNext.current = null
  })

  const ask = () => {
    setConfirming(true)
    focusNext.current = keepButton
  }

  const keep = () => {
    setConfirming(false)
    focusNext.current = cancelButton
  }

  const cancel = async () => {
    setPending(true)
    setError(null)
    try {
      onCancelled(await cancelBooking(token, booking.id))
      setConfirming(false)
      focusNext.current = card
    } catch (caught) {
      setError(messageOf(caught, 'Could not cancel this booking.'))
    } finally {
      setPending(false)
    }
  }

  return (
    <article ref={card} tabIndex={-1} aria-labelledby={titleId} className="flex flex-col gap-md rounded-lg bg-pearl-white p-lg shadow-card">
      <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-xs">
          <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">
            {`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}
          </p>
          <h2 id={titleId} className="text-title font-semibold text-primary">
            {event.name}
          </h2>
          <p className="text-body text-ink-muted">{event.venue}</p>
        </div>
        <div className="flex items-center gap-md sm:flex-col sm:items-end sm:gap-xs">
          <StatusBadge status={booking.status} />
          <p className="font-numeric text-numeric text-primary">{formatPrice(booking.totalPrice)}</p>
          <p className="text-label text-ink-muted">{ticketsLabel(booking.tickets)}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-sm border-t border-dashed border-pearl-soft pt-md">
        <p className="text-caption text-ink-muted">{`Booked ${formatEventDate(booking.bookedAt)}`}</p>
        {canCancel(booking) && !confirming && (
          <button ref={cancelButton} type="button" onClick={ask} className={secondaryButtonClass}>
            Cancel booking
          </button>
        )}
      </div>

      {canCancel(booking) && confirming && (
        <div className="flex flex-col gap-sm rounded-md bg-pearl p-md sm:flex-row sm:items-center sm:justify-between">
          <p className="text-label font-medium text-primary">{`Cancel ${ticketsLabel(booking.tickets)} for ${event.name}?`}</p>
          <div className="flex gap-sm">
            <button ref={keepButton} type="button" onClick={keep} disabled={pending} className={secondaryButtonClass}>
              Keep booking
            </button>
            <button type="button" onClick={cancel} disabled={pending} className={primaryButtonClass}>
              {pending ? 'Cancelling…' : 'Yes, cancel'}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-danger-soft p-md text-label text-danger">
          {error}
        </p>
      )}
    </article>
  )
}

/** The logged-in user's bookings, newest first, with Cancel where it is still allowed. */
export default function MyBookingsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)

  // Load on arrival and on each retry; a reply after leaving the page is ignored.
  useEffect(() => {
    let current = true
    listMyBookings(token).then(
      (bookings) => current && setState({ status: 'ready', bookings }),
      (error: unknown) => current && setState({ status: 'error', message: messageOf(error, 'Could not load your bookings.') }),
    )
    return () => {
      current = false
    }
  }, [token, attempt])

  const retry = () => {
    setState({ status: 'loading' })
    setAttempt((n) => n + 1)
  }

  const replace = (updated: MyBooking) => {
    setState((current) =>
      current.status === 'ready'
        ? { status: 'ready', bookings: current.bookings.map((b) => (b.id === updated.id ? updated : b)) }
        : current,
    )
    const backOnSale = updated.tickets === 1 ? 'It is back on sale.' : 'They are back on sale.'
    setNotice(`Cancelled ${ticketsLabel(updated.tickets)} for ${updated.event.name}. ${backOnSale}`)
  }

  const count = state.status === 'ready' ? state.bookings.length : 0

  return (
    <main className="mx-auto flex w-full max-w-[56rem] flex-col gap-lg px-md py-xl sm:px-lg">
      <div className="flex flex-col gap-xs">
        <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">
          {state.status === 'ready' ? `Your tickets · ${count} ${count === 1 ? 'booking' : 'bookings'}` : 'Your tickets'}
        </p>
        <h1 className="text-headline font-semibold text-primary">My Bookings</h1>
      </div>

      {notice && (
        <p role="status" className="rounded-md bg-success-soft p-md text-body text-success">
          {notice}
        </p>
      )}

      {state.status === 'loading' && (
        <p role="status" className="py-xl text-center text-body text-ink-muted">
          Loading your bookings…
        </p>
      )}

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

      {state.status === 'ready' && count === 0 && (
        <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md py-xl text-center">
          <h2 className="text-title font-semibold text-primary">No bookings yet</h2>
          <p className="text-body text-ink-muted">When you book tickets, they show up here.</p>
          <Link
            to="/events"
            className="inline-flex h-11 items-center rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover"
          >
            Browse events
          </Link>
        </div>
      )}

      {state.status === 'ready' && count > 0 && (
        <ul aria-label="Bookings" className="flex flex-col gap-md">
          {state.bookings.map((booking) => (
            <li key={booking.id}>
              <BookingCard booking={booking} token={token} onCancelled={replace} />
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
