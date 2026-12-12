import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { bookTickets, type Booking } from '../api/bookings'
import type { EventSummary } from '../api/events'
import { formatEventDate, formatEventTime, formatPrice } from './format'

interface BookingDialogProps {
  event: EventSummary
  token: string
  /** Called after a successful booking, so the page can fetch the new seat counts. */
  onBooked: (booking: Booking) => void
  onClose: () => void
}

const ticketsLabel = (count: number) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`

const stepClass =
  'grid size-11 place-items-center rounded-full border border-pearl-soft bg-pearl-white text-title text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-pearl-white'
const secondaryClass =
  'h-11 rounded-md border border-pearl-soft bg-pearl-white px-5 text-label font-medium text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft'
const primaryClass =
  'h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover disabled:cursor-wait disabled:opacity-70'

/**
 * Books tickets for one event (DESIGN.md, Book dialog): a − / count / + stepper up to the seats left,
 * a live total, and Confirm. The server has the final word: its reason is shown if it refuses.
 * Escape, Cancel or a click on the backdrop closes it; focus stays inside while it is open.
 */
export default function BookingDialog({ event, token, onBooked, onClose }: BookingDialogProps) {
  const [tickets, setTickets] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<Booking | null>(null)
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const maxTickets = Math.max(1, event.seatsAvailable)

  // Move focus into the dialog when it opens, and stop the page behind it from scrolling.
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('button:not([disabled])')?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  // Escape closes from anywhere: focus can leave the panel (e.g. when Confirm is replaced by Done).
  useEffect(() => {
    const closeOnEscape = (keyEvent: globalThis.KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  // After booking, Confirm is gone; move focus to Done so keyboard users stay inside the dialog.
  const done = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (booked) done.current?.focus()
  }, [booked])

  const confirm = async () => {
    setPending(true)
    setError(null)
    try {
      const booking = await bookTickets(token, event.id, tickets)
      setBooked(booking)
      onBooked(booking)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Booking failed. Please try again.')
    } finally {
      setPending(false)
    }
  }

  // Tab and Shift+Tab wrap around inside the dialog.
  const onKeyDown = (keyEvent: KeyboardEvent<HTMLDivElement>) => {
    if (keyEvent.key !== 'Tab' || !panel.current) return
    const focusable = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled])')]
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (keyEvent.shiftKey && document.activeElement === first) {
      keyEvent.preventDefault()
      last?.focus()
    } else if (!keyEvent.shiftKey && document.activeElement === last) {
      keyEvent.preventDefault()
      first?.focus()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end bg-primary/60 p-md backdrop-blur-sm sm:place-items-center"
      onMouseDown={(mouseEvent) => mouseEvent.target === mouseEvent.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="animate-rise flex w-full max-w-[28rem] flex-col gap-lg rounded-lg bg-pearl-white p-lg shadow-card"
      >
        <div className="flex flex-col gap-xs">
          <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">
            {`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}
          </p>
          <h2 id={titleId} className="text-headline font-semibold text-primary">
            {event.name}
          </h2>
          <p className="text-body text-ink-muted">{event.venue}</p>
        </div>

        {booked ? (
          <>
            <p role="status" className="rounded-md bg-success-soft p-md text-body text-success">
              {`Booked ${ticketsLabel(booked.tickets)} for ${event.name}. Total paid ${formatPrice(booked.totalPrice)}.`}
            </p>
            <div className="flex justify-end">
              <button ref={done} type="button" onClick={onClose} className={primaryClass}>
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-between gap-md border-y border-pearl-soft py-md">
              <div className="flex flex-col">
                <span className="text-label font-medium text-primary">Tickets</span>
                <span className="text-caption text-ink-muted">{`${formatPrice(event.ticketPrice)} per ticket`}</span>
              </div>
              <div className="flex items-center gap-sm">
                <button
                  type="button"
                  aria-label="Fewer tickets"
                  disabled={tickets <= 1 || pending}
                  onClick={() => setTickets((n) => n - 1)}
                  className={stepClass}
                >
                  <span aria-hidden="true">−</span>
                </button>
                <span aria-live="polite" className="font-numeric min-w-[5.5rem] text-center text-numeric text-primary">
                  {ticketsLabel(tickets)}
                </span>
                <button
                  type="button"
                  aria-label="More tickets"
                  disabled={tickets >= maxTickets || pending}
                  onClick={() => setTickets((n) => n + 1)}
                  className={stepClass}
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
            </div>

            <div className="flex items-baseline justify-between">
              <span className="text-label font-medium text-ink-muted">Total</span>
              <span className="font-numeric text-headline font-semibold text-primary">
                {formatPrice(tickets * event.ticketPrice)}
              </span>
            </div>

            {error && (
              <p role="alert" className="rounded-md bg-danger-soft p-md text-label text-danger">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-sm">
              <button type="button" onClick={onClose} className={secondaryClass}>
                Cancel
              </button>
              <button type="button" disabled={pending} onClick={confirm} className={primaryClass}>
                {pending ? 'Booking…' : 'Confirm booking'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
