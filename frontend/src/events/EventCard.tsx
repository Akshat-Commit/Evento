import { useId } from 'react'
import type { EventSummary } from '../api/events'
import Button from '../components/Button'
import { formatCategory, formatEventDate, formatEventTime, formatPrice, formatSeatsLeft } from './format'
import { isLive, unavailableReason } from './availability'
import { useNow } from './useNow'
import LiveBadge from './LiveBadge'

/** At or below this many seats the count turns amber as a gentle "almost gone" cue (DESIGN.md, seats-low). */
const FEW_SEATS = 5

/**
 * Seats left, as a quiet chip. Amber when few are left; danger red when none are. Green is kept for
 * confirmed bookings, so a plain count stays neutral.
 */
function SeatsBadge({ seats }: { seats: number }) {
  if (seats > 0 && seats <= FEW_SEATS) {
    return <span className="font-numeric text-label font-medium text-amber-ink">{formatSeatsLeft(seats)}</span>
  }
  const tone = seats <= 0 ? 'bg-danger-soft text-danger' : 'bg-pearl-soft text-ink-muted'
  return (
    <span className={`font-numeric rounded-full px-2.5 py-1 text-caption font-medium ${tone}`}>
      {formatSeatsLeft(seats)}
    </span>
  )
}

/**
 * The card's poster, when the event has one. Posters are 2:3; the frame keeps their top. Without one
 * the card simply starts with its details: no dark stand-in block, never a broken image.
 */
function CardPicture({ event }: { event: EventSummary }) {
  if (!event.posterUrl) return null
  return (
      <img
        src={event.posterUrl}
        alt={`Poster for ${event.name}`}
        width={1024}
        height={1536}
        loading="lazy"
        decoding="async"
        className="aspect-[4/5] w-full bg-obsidian-raised object-cover object-top"
      />
  )
}

interface EventCardProps {
  event: EventSummary
  /** Opens booking for this event; the button is disabled when it is sold out or has started. */
  onBook?: (event: EventSummary) => void
}

/** One event on the dashboard (DESIGN.md, event-card). */
export default function EventCard({ event, onBook }: EventCardProps) {
  const titleId = useId()
  const now = useNow()
  const unavailable = unavailableReason(event, now)
  return (
    <article
      aria-labelledby={titleId}
      className="flex w-full flex-col overflow-hidden rounded-lg bg-pearl-white shadow-card"
    >
      <CardPicture event={event} />
      <div className="flex flex-1 flex-col gap-md p-lg">
        <div className="flex items-center justify-between gap-sm">
          <span className="rounded-full bg-pearl-soft px-2.5 py-1 text-caption font-medium text-ink-muted">
            {formatCategory(event.category)}
          </span>
          {isLive(event.date, now) ? <LiveBadge /> : <SeatsBadge seats={event.seatsAvailable} />}
        </div>

        <div className="flex flex-col gap-xs">
          <h3 id={titleId} className="text-title font-semibold text-primary">
            {event.name}
          </h3>
          <p className="text-body text-ink-muted">{event.venue}</p>
        </div>

        <div className="mt-auto flex items-end justify-between gap-sm border-t border-pearl-soft pt-md">
          <p className="flex flex-col text-label text-primary">
            <span>{formatEventDate(event.date)}</span>
            <span className="text-ink-muted">{formatEventTime(event.date)}</span>
          </p>
          <p className="font-numeric text-numeric text-primary">{formatPrice(event.ticketPrice)}</p>
        </div>

        <Button disabled={unavailable !== null} onClick={() => onBook?.(event)} className="w-full">
          {unavailable ?? 'Book tickets'}
        </Button>
      </div>
    </article>
  )
}
