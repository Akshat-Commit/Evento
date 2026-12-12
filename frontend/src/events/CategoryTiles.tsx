import type { Category } from '../api/events'
import { formatCategory } from './format'

/** 8×8 pixel-art icons, drawn in the same blocky spirit as the logo's letters. "X" is a filled pixel. */
const ICONS: Record<Category, readonly string[]> = {
  concert: ['........', '..XXXXXX', '..X....X', '..X....X', '..X....X', 'XXX..XXX', 'XXX..XXX', '........'],
  conference: ['XXXXXXXX', 'X......X', 'X.XX...X', 'X.XXXX.X', 'X......X', 'XXXXXXXX', '...XX...', '..XXXX..'],
  sports: ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '..XXXX..', '.XXXXXX.'],
  theatre: ['.XXXXXX.', 'XXXXXXXX', 'X..XX..X', 'XXXXXXXX', 'XXXXXXXX', 'X.XXXX.X', 'XX....XX', '.XXXXXX.'],
}

const CATEGORIES = Object.keys(ICONS) as Category[]

function PixelIcon({ category }: { category: Category }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 8 8" shapeRendering="crispEdges" fill="currentColor" className="size-12">
      {ICONS[category].flatMap((row, y) =>
        [...row].map((pixel, x) => (pixel === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)),
      )}
    </svg>
  )
}

interface CategoryTilesProps {
  selected: Category | null
  /** Called with the chosen category, or null when the chosen tile is pressed again. */
  onSelect: (category: Category | null) => void
}

/** "Explore events": one toggle tile per category (DESIGN.md, category-tile). */
export default function CategoryTiles({ selected, onSelect }: CategoryTilesProps) {
  return (
    <section aria-labelledby="explore-heading" className="flex flex-col gap-md">
      <h2 id="explore-heading" className="text-headline font-semibold text-primary">
        Explore events
      </h2>
      <div role="group" aria-labelledby="explore-heading" className="grid grid-cols-2 gap-md sm:grid-cols-4">
        {CATEGORIES.map((category) => {
          const active = selected === category
          return (
            <button
              key={category}
              type="button"
              aria-pressed={active}
              onClick={() => onSelect(active ? null : category)}
              className={`flex flex-col items-center gap-md rounded-lg p-lg shadow-card transition-[transform,background-color,color] duration-[120ms] ease-out hover:-translate-y-0.5 ${
                active ? 'bg-primary text-pearl' : 'bg-pearl-white text-primary'
              }`}
            >
              <span className="text-label font-semibold">{formatCategory(category)}</span>
              <span className={active ? 'text-lustre' : 'text-primary'}>
                <PixelIcon category={category} />
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
