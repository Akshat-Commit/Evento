import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { bookTickets, type Booking } from '../api/bookings'
import type { EventSummary } from '../api/events'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { formatEventDate, formatEventTime, formatPrice } from './format'

interface BookingDialogProps {
  event: EventSummary
  token: string
  /** Called after a successful booking, so the page can fetch the new seat counts. */
  onBooked: (booking: Booking) => void
  onClose: () => void
}

const ticketsLabel = (count: number) => `${count} ${count === 1 ? 'ticket' : 'tickets'}`

/** Where the count settles; at a limit it also shakes sideways once (not with reduced motion). */
const settle = (atLimit: boolean, reduced: boolean | null) =>
  atLimit && !reduced ? { y: 0, opacity: 1, x: [0, -4, 4, -2, 0] } : { y: 0, opacity: 1, x: 0 }

const stepClass =
  'grid size-11 place-items-center rounded-full border border-pearl-soft bg-pearl-white text-title text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-pearl-white'

/**
 * Books tickets for one event (DESIGN.md, Book dialog): the poster beside the details when there is one,
 * the event's About text when it has one, a − / count / + stepper up to the seats left,
 * a live total, and Confirm. The server has the final word: its reason is shown if it refuses.
 * Built on Modal, which handles Escape, the backdrop click, the focus trap and the scroll lock.
 */
export default function BookingDialog({ event, token, onBooked, onClose }: BookingDialogProps) {
  const [tickets, setTickets] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<Booking | null>(null)
  const maxTickets = Math.max(1, event.seatsAvailable)
  // Which way the last step went (-1, 0, +1), so the count rolls in from that side.
  const [direction, setDirection] = useState(0)
  const reduced = useReducedMotion()
  const step = (by: -1 | 1) => {
    setDirection(by)
    setTickets((n) => n + by)
  }
  // DESIGN.md: the stepper gives a small horizontal shake when it reaches its minimum or maximum.
  const reachedLimit = (direction < 0 && tickets === 1) || (direction > 0 && tickets === maxTickets)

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

  // District-style: with a poster the dialog widens and shows it beside the details.
  const poster = event.posterUrl ? (
    <img
      src={event.posterUrl}
      alt={`Poster for ${event.name}`}
      width={1024}
      height={1536}
      className="aspect-[16/10] w-full rounded-md bg-obsidian-raised object-cover object-top md:aspect-[4/5] md:self-start"
    />
  ) : undefined

  return (
    <Modal
      size={poster ? 'lg' : 'sm'}
      aside={poster}
      eyebrow={`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}
      title={event.name}
      subtitle={event.venue}
      onClose={onClose}
      locked={pending}
    >
      {booked ? (
        <>
          <p role="status" className="rounded-md bg-success-soft p-md text-body text-success">
            {`Booked ${ticketsLabel(booked.tickets)} for ${event.name}. Total paid ${formatPrice(booked.totalPrice)}.`}
          </p>
          <div className="flex justify-end">
            <Button ref={done} onClick={onClose}>
              Done
            </Button>
          </div>
        </>
      ) : (
        <>
          {event.description && (
            <section className="flex flex-col gap-xs">
              <h3 className="text-label font-semibold text-primary">About</h3>
              <p className="whitespace-pre-line text-body text-ink-muted">{event.description}</p>
            </section>
          )}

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
                onClick={() => step(-1)}
                className={stepClass}
              >
                <span aria-hidden="true">−</span>
              </button>
              {/* The live region stays put; only the text inside it rolls, so every new count is announced. */}
              <span aria-live="polite" className="font-numeric min-w-[5.5rem] overflow-hidden text-center text-numeric text-primary">
                <motion.span
                  key={tickets}
                  className="inline-block"
                  initial={reduced || direction === 0 ? false : { y: direction * 10, opacity: 0 }}
                  animate={settle(reachedLimit, reduced)}
                  transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
                >
                  {ticketsLabel(tickets)}
                </motion.span>
              </span>
              <button
                type="button"
                aria-label="More tickets"
                disabled={tickets >= maxTickets || pending}
                onClick={() => step(1)}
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
            <Button variant="secondary" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button busy={pending} onClick={confirm}>
              {pending ? 'Booking…' : 'Confirm booking'}
            </Button>
          </div>
        </>
      )}
    </Modal>
  )
}
