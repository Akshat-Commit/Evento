import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Link } from 'react-router'
import { BOOKING_CANCELLED, BOOKING_CONFIRMED, cancelBooking, listMyBookings, type MyBooking } from '../api/bookings'
import { useAuth } from '../auth/useAuth'
import Button from '../components/Button'
import Reveal from '../components/Reveal'
import { useToast } from '../components/useToast'
import { LoadingPlaceholder, SkeletonBlock } from '../components/Skeleton'
import { buttonClass } from '../components/buttonClass'
import { formatEventDate, formatEventTime, formatPrice } from '../events/format'

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; bookings: MyBooking[] }

const messageOf = (error: unknown, fallback: string) => (error instanceof Error ? error.message : fallback)
const ticketsLabel = (count: number) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`


/** Cancelling is allowed only for a confirmed booking whose event has not started (the server checks too). */
const canCancel = (booking: MyBooking, now = Date.now()) =>
  booking.status === BOOKING_CONFIRMED && new Date(booking.event.date).getTime() > now

/**
 * Events have a start time but no end time, so a show counts as live for this long after it starts,
 * and as over after that. Only used to explain why Cancel is gone; the rule itself is "not after the start".
 */
const LIVE_FOR_MS = 3 * 60 * 60 * 1000

/** For a confirmed booking whose event has started: is the show on right now, or over? Otherwise null. */
function startedPhase(booking: MyBooking, now = Date.now()): 'live' | 'over' | null {
  if (booking.status !== BOOKING_CONFIRMED) return null
  const startsAt = new Date(booking.event.date).getTime()
  if (startsAt > now) return null
  return now - startsAt < LIVE_FOR_MS ? 'live' : 'over'
}

/** Says why a started booking can no longer be cancelled: a pulsing "Live now", or a quiet "Event over". */
function StartedNote({ phase }: { phase: 'live' | 'over' }) {
  const live = phase === 'live'
  return (
    <div className="flex flex-wrap items-center gap-sm">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-caption font-medium ${
          live ? 'bg-danger-soft text-danger' : 'bg-pearl text-ink-muted'
        }`}
      >
        {live && <span aria-hidden="true" className="size-2 rounded-full bg-danger motion-safe:animate-pulse" />}
        {live ? 'Live now' : 'Event over'}
      </span>
      <p className="text-caption text-ink-muted">
        {live
          ? "The show has started, so this booking can't be cancelled."
          : "This event has ended, so this booking can't be cancelled."}
      </p>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  const cancelled = status === BOOKING_CANCELLED
  return (
    <span
      className={`rounded-full px-2.5 py-1 text-caption font-medium ${
        cancelled ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'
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
  const phase = startedPhase(booking)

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
    <article ref={card} tabIndex={-1} aria-labelledby={titleId} className="flex flex-col gap-md overflow-hidden rounded-lg bg-pearl-white p-lg shadow-card">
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

      <div className="relative flex flex-wrap items-center justify-between gap-sm border-t border-dashed border-pearl-soft pt-md">
        {/* Ticket notches where the tear line meets the card's edges; page-coloured, so they read as cut-outs. */}
        <span aria-hidden="true" className="absolute -top-3 -left-[2.25rem] size-6 rounded-full bg-pearl" />
        <span aria-hidden="true" className="absolute -top-3 -right-[2.25rem] size-6 rounded-full bg-pearl" />
        <p className="text-caption text-ink-muted">{`Booked ${formatEventDate(booking.bookedAt)}`}</p>
        {phase && <StartedNote phase={phase} />}
        {canCancel(booking) && !confirming && (
          <Button ref={cancelButton} variant="secondary" onClick={ask}>
            Cancel booking
          </Button>
        )}
      </div>

      {canCancel(booking) && confirming && (
        <div className="flex flex-col gap-sm rounded-md bg-pearl p-md sm:flex-row sm:items-center sm:justify-between">
          <p className="text-label font-medium text-primary">{`Cancel ${ticketsLabel(booking.tickets)} for ${event.name}?`}</p>
          <div className="flex gap-sm">
            <Button ref={keepButton} variant="secondary" onClick={keep} disabled={pending}>
              Keep booking
            </Button>
            <Button onClick={cancel} busy={pending}>
              {pending ? 'Cancelling…' : 'Yes, cancel'}
            </Button>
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

/** The shape of one booking card while the list loads: event details, the totals, the booked line. */
function BookingCardSkeleton() {
  return (
    <div className="flex flex-col gap-md rounded-lg bg-pearl-white p-lg shadow-card">
      <div className="flex flex-col gap-md sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-xs">
          <SkeletonBlock className="h-3 w-40" />
          <SkeletonBlock className="h-6 w-48" />
          <SkeletonBlock className="h-5 w-32" />
        </div>
        <div className="flex items-center gap-md sm:flex-col sm:items-end sm:gap-xs">
          <SkeletonBlock className="h-6 w-20 rounded-full" />
          <SkeletonBlock className="h-5 w-16" />
          <SkeletonBlock className="h-4 w-14" />
        </div>
      </div>
      <div className="flex items-center justify-between gap-sm border-t border-dashed border-pearl-soft pt-md">
        <SkeletonBlock className="h-4 w-36" />
      </div>
    </div>
  )
}

/** The logged-in user's bookings, newest first, with Cancel where it is still allowed. */
export default function MyBookingsPage() {
  const { session } = useAuth()
  const token = session?.token ?? ''
  const [state, setState] = useState<LoadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const { show } = useToast()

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
    show(`Cancelled ${ticketsLabel(updated.tickets)} for ${updated.event.name}. ${backOnSale}`)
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

      {state.status === 'loading' && (
        <LoadingPlaceholder label="Loading your bookings…" className="flex flex-col gap-md">
          <BookingCardSkeleton />
          <BookingCardSkeleton />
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

      {state.status === 'ready' && count === 0 && (
        <div className="mx-auto flex max-w-[28rem] flex-col items-center gap-md py-xl text-center">
          <h2 className="text-title font-semibold text-primary">No bookings yet</h2>
          <p className="text-body text-ink-muted">When you book tickets, they show up here.</p>
          <Link
            to="/events"
            className={buttonClass('primary')}
          >
            Browse events
          </Link>
        </div>
      )}

      {state.status === 'ready' && count > 0 && (
        <ul aria-label="Bookings" className="flex flex-col gap-md">
          {state.bookings.map((booking, index) => (
            <Reveal key={booking.id} as="li" index={index}>
              <BookingCard booking={booking} token={token} onCancelled={replace} />
            </Reveal>
          ))}
        </ul>
      )}
    </main>
  )
}
