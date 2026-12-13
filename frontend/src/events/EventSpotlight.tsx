import { useEffect, useState, type FocusEvent } from 'react'
import type { EventSummary } from '../api/events'
import Button from '../components/Button'
import PixelGrid from '../components/PixelGrid'
import { formatEventDate, formatEventTime, formatPrice, formatSeatsLeft } from './format'
import { isLive, unavailableReason } from './availability'
import { useNow } from './useNow'
import LiveBadge from './LiveBadge'

/** How many of the soonest poster events take turns in the spotlight. */
const FEATURED_COUNT = 5
/** How long each slide stays before the next one, while the slideshow plays. */
const SLIDE_MS = 6000

const arrowClass =
  'focus-on-dark grid size-11 shrink-0 place-items-center rounded-full border border-obsidian-line bg-obsidian-raised/80 text-pearl backdrop-blur transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover'

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

interface EventSpotlightProps {
  events: EventSummary[]
  /** Opens booking for an event; the button is disabled when it is sold out or has started. */
  onBook?: (event: EventSummary) => void
}

/**
 * The obsidian spotlight at the top of the dashboard: the soonest events that have a poster, one at a
 * time, over a blurred copy of the poster. It plays by itself, pauses while hovered or focused, and
 * starts paused for people who prefer reduced motion. A Pause button stops it for good.
 */
export default function EventSpotlight({ events, onBook }: EventSpotlightProps) {
  const now = useNow()
  // Bookable events lead; a show that is already on is featured only when nothing else has a poster.
  const withPosters = events.filter((event) => event.posterUrl)
  const notStarted = withPosters.filter((event) => new Date(event.date).getTime() > now)
  const featured = (notStarted.length > 0 ? notStarted : withPosters).slice(0, FEATURED_COUNT)
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(() => !prefersReducedMotion())
  const [held, setHeld] = useState(false)
  const many = featured.length > 1

  // Next slide after SLIDE_MS. Depending on `index` restarts the wait after every manual move.
  useEffect(() => {
    if (!many || !playing || held) return
    const timer = window.setTimeout(() => setIndex((i) => (i + 1) % featured.length), SLIDE_MS)
    return () => window.clearTimeout(timer)
  }, [many, playing, held, index, featured.length])

  if (featured.length === 0) return null

  const shown = Math.min(index, featured.length - 1)
  const current = featured[shown]
  const go = (next: number) => setIndex((next + featured.length) % featured.length)
  const unavailable = unavailableReason(current, now)
  const releaseOnBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setHeld(false)
  }

  return (
    <section
      aria-label="Featured events"
      aria-roledescription="carousel"
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={releaseOnBlur}
      className="relative isolate overflow-hidden bg-primary text-pearl"
    >
      {/* The poster again, blurred, as the backdrop; then a wash so the text stays readable. */}
      <img
        key={`backdrop-${current.id}`}
        src={current.posterUrl ?? undefined}
        alt=""
        aria-hidden="true"
        className="animate-fade absolute inset-0 -z-10 size-full scale-110 object-cover opacity-45 blur-3xl"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-primary via-primary/85 to-primary/40" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-24 bg-gradient-to-t from-primary to-transparent" />
      <PixelGrid />

      <div className="relative mx-auto flex min-h-[38rem] max-w-[1200px] items-center gap-md px-md py-xl sm:px-lg md:min-h-[40rem] md:py-16">
        {many && (
          <button type="button" aria-label="Previous event" onClick={() => go(shown - 1)} className={`${arrowClass} hidden sm:grid`}>
            <span aria-hidden="true">‹</span>
          </button>
        )}

        <div
          key={current.id}
          aria-live={playing && !held ? 'off' : 'polite'}
          className="animate-rise flex flex-1 flex-col-reverse items-center justify-between gap-xl md:flex-row md:gap-2xl md:px-lg"
        >
          <div className="flex max-w-[40rem] flex-col items-center gap-md text-center md:items-start md:text-left">
            {isLive(current.date, now) && <LiveBadge />}
            <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-pearl-muted">
              {`${formatEventDate(current.date)} · ${formatEventTime(current.date)}`}
            </p>
            <h2 className="font-display text-display leading-[1.1] tracking-[-0.02em] text-pearl">{current.name}</h2>
            <p className="text-title text-pearl-soft">{current.venue}</p>
            <p className="flex items-baseline gap-sm text-label text-pearl-muted">
              <span className="font-numeric text-numeric text-pearl">{formatPrice(current.ticketPrice)}</span>
              <span aria-hidden="true">·</span>
              <span>{formatSeatsLeft(current.seatsAvailable)}</span>
            </p>
            <Button
              variant="onDark"
              disabled={unavailable !== null}
              onClick={() => onBook?.(current)}
              className="mt-sm"
            >
              {unavailable ?? 'Book tickets'}
            </Button>
          </div>

          <img
            src={current.posterUrl ?? undefined}
            alt={`Poster for ${current.name}`}
            width={1024}
            height={1536}
            decoding="async"
            className="aspect-[2/3] w-52 shrink-0 rounded-lg border border-obsidian-line bg-obsidian-raised object-cover object-top shadow-card sm:w-64 md:w-80"
          />
        </div>

        {many && (
          <button type="button" aria-label="Next event" onClick={() => go(shown + 1)} className={`${arrowClass} hidden sm:grid`}>
            <span aria-hidden="true">›</span>
          </button>
        )}
      </div>

      {many && (
        <div className="relative flex items-center justify-center pb-lg">
          {featured.map((event, i) => (
            <button
              key={event.id}
              type="button"
              aria-label={`Show event ${i + 1} of ${featured.length}`}
              aria-current={i === shown ? 'true' : undefined}
              onClick={() => setIndex(i)}
              className="focus-on-dark grid size-11 place-items-center"
            >
              <span
                className={`block h-1.5 rounded-full transition-colors duration-[120ms] ease-out ${
                  i === shown ? 'w-6 bg-pearl' : 'w-1.5 bg-pearl-muted'
                }`}
              />
            </button>
          ))}
          <button
            type="button"
            aria-label={playing ? 'Pause slideshow' : 'Play slideshow'}
            onClick={() => setPlaying((value) => !value)}
            className="focus-on-dark ml-sm grid size-11 place-items-center rounded-full text-pearl-muted transition-colors duration-[120ms] ease-out hover:text-pearl"
          >
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="currentColor" className="size-4">
              {playing ? (
                <>
                  <rect x="4" y="3" width="3" height="10" rx="0.5" />
                  <rect x="9" y="3" width="3" height="10" rx="0.5" />
                </>
              ) : (
                <path d="M5 3.2v9.6a.5.5 0 0 0 .77.42l7.4-4.8a.5.5 0 0 0 0-.84l-7.4-4.8A.5.5 0 0 0 5 3.2Z" />
              )}
            </svg>
          </button>
        </div>
      )}
    </section>
  )
}
