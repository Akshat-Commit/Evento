import { LoadingPlaceholder, SkeletonBlock } from '../components/Skeleton'

/** The shape of one EventCard: poster frame, chips, title and venue, date and price, Book button. */
function EventCardSkeleton() {
  return (
    <div className="flex w-full flex-col overflow-hidden rounded-lg bg-pearl-white shadow-card">
      <SkeletonBlock className="aspect-[4/5] w-full rounded-none" />
      <div className="flex flex-1 flex-col gap-md p-lg">
        <div className="flex items-center justify-between gap-sm">
          <SkeletonBlock className="h-6 w-20 rounded-full" />
          <SkeletonBlock className="h-6 w-24 rounded-full" />
        </div>
        <div className="flex flex-col gap-xs">
          <SkeletonBlock className="h-6 w-3/4" />
          <SkeletonBlock className="h-5 w-1/2" />
        </div>
        <div className="flex items-end justify-between gap-sm border-t border-pearl-soft pt-md">
          <div className="flex flex-col gap-xs">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-16" />
          </div>
          <SkeletonBlock className="h-5 w-16" />
        </div>
        <SkeletonBlock className="h-11 w-full rounded-md" />
      </div>
    </div>
  )
}

interface EventGridSkeletonProps {
  /** What screen readers hear while it shows, e.g. "Loading events…". */
  label: string
  /** How many placeholder cards; one row on the widest grid is 3. */
  count?: number
}

/** Placeholder cards laid out in the same grid as the real event list. */
export function EventGridSkeleton({ label, count = 6 }: EventGridSkeletonProps) {
  return (
    <LoadingPlaceholder label={label} className="grid gap-lg sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <EventCardSkeleton key={i} />
      ))}
    </LoadingPlaceholder>
  )
}

/**
 * Holds the spotlight's place on obsidian while events load, so the page does not jump when it arrives.
 * Decorative only: the grid's placeholder announces the loading.
 */
export function SpotlightSkeleton() {
  return (
    <div aria-hidden="true" className="bg-primary">
      <div className="mx-auto flex min-h-[38rem] max-w-[1200px] items-center px-md py-xl sm:px-lg md:min-h-[40rem] md:py-16">
        <div className="flex flex-1 flex-col-reverse items-center justify-between gap-xl sm:px-[3.5rem] md:flex-row md:gap-2xl md:px-[4.5rem]">
          <div className="flex w-full max-w-[40rem] flex-col items-center gap-md md:items-start">
            <SkeletonBlock tone="dark" className="h-3 w-48" />
            <SkeletonBlock tone="dark" className="h-10 w-3/4" />
            <SkeletonBlock tone="dark" className="h-6 w-1/2" />
            <SkeletonBlock tone="dark" className="h-5 w-40" />
            <SkeletonBlock tone="dark" className="mt-sm h-11 w-36 rounded-md" />
          </div>
          <SkeletonBlock tone="dark" className="aspect-[2/3] w-52 shrink-0 rounded-lg sm:w-64 md:w-80" />
        </div>
      </div>
    </div>
  )
}
