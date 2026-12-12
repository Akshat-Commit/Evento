// The pixel grid motif (DESIGN.md, Shapes): faint 64px squares clustered in stepped blocks at
// the left and right edges, echoing the logo's pixel letters. Decoration only.

const CELL = 64
const WIDTH = 1280
const HEIGHT = 320

/** [column, row] of each drawn cell in the left cluster; the right cluster mirrors it. */
const LEFT_CLUSTER: ReadonlyArray<readonly [number, number]> = [
  [0, 0], [1, 0], [2, 0], [3, 0],
  [0, 1], [1, 1], [2, 1],
  [0, 2], [1, 2],
  [0, 3], [1, 3],
  [0, 4], [1, 4], [2, 4],
]

const cells = LEFT_CLUSTER.flatMap(([col, row]) => [
  { x: col * CELL, y: row * CELL },
  { x: WIDTH - (col + 1) * CELL, y: row * CELL },
])

export default function PixelGrid() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 hidden h-full w-full text-obsidian-line sm:block"
    >
      <defs>
        {/* Visible at the edges, fading to nothing towards the centre where the text sits. */}
        <linearGradient id="pixel-grid-fade" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="white" />
          <stop offset="0.28" stopColor="white" stopOpacity="0" />
          <stop offset="0.72" stopColor="white" stopOpacity="0" />
          <stop offset="1" stopColor="white" />
        </linearGradient>
        <mask id="pixel-grid-mask">
          <rect width={WIDTH} height={HEIGHT} fill="url(#pixel-grid-fade)" />
        </mask>
      </defs>
      <g mask="url(#pixel-grid-mask)" fill="none" stroke="currentColor" strokeWidth="1">
        {cells.map(({ x, y }) => (
          <rect key={`${x}-${y}`} x={x + 0.5} y={y + 0.5} width={CELL} height={CELL} />
        ))}
      </g>
    </svg>
  )
}
