import { useId } from 'react'
import type { EventSummary } from '../api/events'
import { formatCategory, formatEventDate, formatEventTime, formatPrice, formatSeatsLeft } from './format'
import PixelIcon from './PixelIcon'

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

/**
 * The card's picture: the event's poster, or (without one) its category's pixel icon on obsidian,
 * so the grid never shows a gap or a broken image. Posters are 2:3; the frame keeps their top.
 */
function CardPicture({ event }: { event: EventSummary }) {
  if (event.posterUrl) {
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
  return (
    <div aria-hidden="true" className="bg-obsidian-texture grid aspect-[4/5] w-full place-items-center text-lustre">
      <PixelIcon category={event.category} className="size-16" />
    </div>
  )
}

/** One event on the dashboard (DESIGN.md, event-card). */
export default function EventCard({ event, index = 0 }: { event: EventSummary; index?: number }) {
  const titleId = useId()
  return (
    <article
      aria-labelledby={titleId}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
      className="animate-rise flex w-full flex-col overflow-hidden rounded-lg bg-pearl-white shadow-card"
    >
      <CardPicture event={event} />
      <div className="flex flex-1 flex-col gap-md p-lg">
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
      </div>
    </article>
  )
}
