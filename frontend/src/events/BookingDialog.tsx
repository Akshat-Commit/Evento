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

const stepClass =
  'grid size-11 place-items-center rounded-full border border-pearl-soft bg-pearl-white text-title text-primary transition-colors duration-[120ms] ease-out hover:bg-pearl-soft disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-pearl-white'

/**
 * Books tickets for one event (DESIGN.md, Book dialog): a − / count / + stepper up to the seats left,
 * a live total, and Confirm. The server has the final word: its reason is shown if it refuses.
 * Built on Modal, which handles Escape, the backdrop click, the focus trap and the scroll lock.
 */
export default function BookingDialog({ event, token, onBooked, onClose }: BookingDialogProps) {
  const [tickets, setTickets] = useState(1)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [booked, setBooked] = useState<Booking | null>(null)
  const maxTickets = Math.max(1, event.seatsAvailable)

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

  return (
    <Modal
      size="sm"
      eyebrow={`${formatEventDate(event.date)} · ${formatEventTime(event.date)}`}
      title={event.name}
      subtitle={event.venue}
      onClose={onClose}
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
            <Button variant="secondary" onClick={onClose}>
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
