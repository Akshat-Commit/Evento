import { useState } from 'react'
import type { EventSummary } from '../api/events'
import PixelGrid from '../components/PixelGrid'
import { formatCategory, formatEventDate, formatEventTime, formatPrice, formatSeatsLeft } from './format'

/** How many of the soonest events take turns in the spotlight. */
const FEATURED_COUNT = 5

const arrowClass =
  'focus-on-dark grid size-11 shrink-0 place-items-center rounded-full border border-obsidian-line bg-obsidian-raised text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover'

/** A ticket stub drawn in CSS: the spotlight's picture, since events carry no images. Decorative. */
function TicketStub({ event }: { event: EventSummary }) {
  return (
    <div
      aria-hidden="true"
      className="hidden w-64 shrink-0 -rotate-3 flex-col rounded-lg border border-obsidian-line bg-obsidian-raised text-pearl shadow-card md:flex"
    >
      <div className="flex flex-col gap-sm p-lg">
        <span className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-pearl-muted">
          {formatCategory(event.category)}
        </span>
        <span className="font-display text-headline leading-tight text-lustre">Admit one</span>
        <span className="line-clamp-2 text-label text-pearl">{event.name}</span>
      </div>
      {/* Tear line with a notch cut out of each side. */}
      <div className="relative border-t border-dashed border-obsidian-line">
        <span className="absolute -top-2.5 -left-2.5 size-5 rounded-full bg-primary" />
        <span className="absolute -top-2.5 -right-2.5 size-5 rounded-full bg-primary" />
      </div>
      <div className="flex items-center justify-between p-lg font-numeric text-caption text-pearl-muted">
        <span>№ {event.code}</span>
        <span>{formatEventTime(event.date)}</span>
      </div>
    </div>
  )
}

/** The obsidian spotlight at the top of the dashboard: the next few events, one at a time. */
export default function EventSpotlight({ events }: { events: EventSummary[] }) {
  const featured = events.slice(0, FEATURED_COUNT)
  const [index, setIndex] = useState(0)
  if (featured.length === 0) return null

  const current = featured[Math.min(index, featured.length - 1)]
  const many = featured.length > 1
  const go = (next: number) => setIndex((next + featured.length) % featured.length)

  return (
    <section
      aria-label="Featured events"
      aria-roledescription="carousel"
      className="bg-obsidian-texture relative overflow-hidden text-pearl"
    >
      <PixelGrid />
      <div className="relative mx-auto flex max-w-[1200px] items-center gap-md px-md py-xl sm:px-lg sm:py-16">
        {many && (
          <button type="button" aria-label="Previous event" onClick={() => go(index - 1)} className={`${arrowClass} hidden sm:grid`}>
            <span aria-hidden="true">‹</span>
          </button>
        )}

        <div
          key={current.id}
          aria-live="polite"
          className="animate-rise flex flex-1 flex-col items-center justify-between gap-xl md:flex-row md:px-lg"
        >
          <div className="flex flex-col items-center gap-sm text-center md:items-start md:text-left">
            <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-pearl-muted">
              {`${formatEventDate(current.date)} · ${formatEventTime(current.date)}`}
            </p>
            <h2 className="font-display text-display leading-[1.1] tracking-[-0.02em] text-pearl">{current.name}</h2>
            <p className="text-body text-pearl-muted">{current.venue}</p>
            <p className="flex items-baseline gap-sm text-label text-pearl-muted">
              <span className="font-numeric text-numeric text-pearl">{formatPrice(current.ticketPrice)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatSeatsLeft(current.seatsAvailable)}</span>
            </p>
          </div>
          <TicketStub event={current} />
        </div>

        {many && (
          <button type="button" aria-label="Next event" onClick={() => go(index + 1)} className={`${arrowClass} hidden sm:grid`}>
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>

      {many && (
        <div className="relative flex items-center justify-center gap-xs pb-lg">
          {featured.map((event, i) => (
            <button
              key={event.id}
              type="button"
              aria-label={`Show event ${i + 1} of ${featured.length}`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setIndex(i)}
              className="focus-on-dark grid h-11 w-6 place-items-center"
            >
              <span
                className={`block h-1.5 rounded-full transition-colors duration-[120ms] ease-out ${
                  i === index ? 'w-6 bg-pearl' : 'w-1.5 bg-pearl-muted'
                }`}
              />
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
