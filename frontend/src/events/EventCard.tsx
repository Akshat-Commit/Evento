import { useId } from 'react'
import type { EventSummary } from '../api/events'
import { formatCategory, formatEventDate, formatEventTime, formatPrice, formatSeatsLeft } from './format'

/** Below this many seats the count is shown in amber as a gentle "almost gone" cue. */
const FEW_SEATS = 10

function SeatsBadge({ seats }: { seats: number }) {
  const tone =
    seats <= 0
      ? 'bg-danger-soft text-danger'
      : seats <= FEW_SEATS
        ? 'bg-pearl-soft text-amber-ink'
        : 'bg-success-soft text-success'
  return (
    <span className={`rounded-full px-2.5 py-1 text-caption font-medium ${tone}`}>{formatSeatsLeft(seats)}</span>
  )
}

/** One event on the dashboard (DESIGN.md, event-card). */
export default function EventCard({ event, index = 0 }: { event: EventSummary; index?: number }) {
  const titleId = useId()
  return (
    <article
      aria-labelledby={titleId}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="animate-rise flex w-full flex-col gap-md rounded-lg bg-pearl-white p-lg shadow-card"
    >
      <div className="flex items-center justify-between gap-sm">
        <span className="rounded-full bg-pearl-soft px-2.5 py-1 text-caption font-medium text-primary">
          {formatCategory(event.category)}
        </span>
        <SeatsBadge seats={event.seatsAvailable} />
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
    </article>
  )
}
