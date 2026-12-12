import type { Category } from '../api/events'

/** 8×8 pixel-art icons, drawn in the same blocky spirit as the logo's letters. "X" is a filled pixel. */
const ICONS: Record<Category, readonly string[]> = {
  concert: ['........', '..XXXXXX', '..X....X', '..X....X', '..X....X', 'XXX..XXX', 'XXX..XXX', '........'],
  conference: ['XXXXXXXX', 'X......X', 'X.XX...X', 'X.XXXX.X', 'X......X', 'XXXXXXXX', '...XX...', '..XXXX..'],
  sports: ['XXXXXXXX', 'X.XXXX.X', 'X.XXXX.X', '.XXXXXX.', '..XXXX..', '...XX...', '..XXXX..', '.XXXXXX.'],
  theatre: ['.XXXXXX.', 'XXXXXXXX', 'X..XX..X', 'XXXXXXXX', 'XXXXXXXX', 'X.XXXX.X', 'XX....XX', '.XXXXXX.'],
}

/** A category's pixel icon in the current text colour. Decorative. */
export default function PixelIcon({ category, className = 'size-12' }: { category: Category; className?: string }) {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 8 8" shapeRendering="crispEdges" fill="currentColor" className={className}>
      {ICONS[category].flatMap((row, y) =>
        [...row].map((pixel, x) => (pixel === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} /> : null)),
      )}
    </svg>
  )
}
