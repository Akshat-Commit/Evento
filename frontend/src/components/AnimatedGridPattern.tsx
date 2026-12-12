// Animated Grid Pattern from Magic UI by Dillion Verma
// Copyright (c) Magic UI. Licensed under MIT: https://github.com/magicuidesign/magicui/blob/main/LICENSE.md
// Source: https://github.com/magicuidesign/magicui (d7207e5), via craftwork.design
// Adapted for Evento: DESIGN.md colours (faint pearl lines, lustre squares), no cn() helper, a guard for
// browsers without ResizeObserver, and a still grid (no squares) when the user prefers reduced motion.
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useId, useRef, useState, type ComponentPropsWithoutRef } from 'react'

export interface AnimatedGridPatternProps extends ComponentPropsWithoutRef<'svg'> {
  width?: number
  height?: number
  x?: number
  y?: number
  strokeDasharray?: number
  numSquares?: number
  maxOpacity?: number
  duration?: number
  repeatDelay?: number
}

type Square = {
  id: number
  pos: [number, number]
  iteration: number
}

/** A decorative SVG grid whose cells softly light up and fade at random. */
export default function AnimatedGridPattern({
  width = 40,
  height = 40,
  x = -1,
  y = -1,
  strokeDasharray = 0,
  numSquares = 50,
  className = '',
  maxOpacity = 0.5,
  duration = 4,
  repeatDelay = 0.5,
  ...props
}: AnimatedGridPatternProps) {
  const id = useId()
  const reduced = useReducedMotion()
  const containerRef = useRef<SVGSVGElement | null>(null)
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 })
  const [squares, setSquares] = useState<Array<Square>>([])

  const getPos = useCallback((): [number, number] => {
    return [
      Math.floor((Math.random() * dimensions.width) / width),
      Math.floor((Math.random() * dimensions.height) / height),
    ]
  }, [dimensions.height, dimensions.width, height, width])

  const updateSquarePosition = useCallback(
    (squareId: number) => {
      setSquares((currentSquares) => {
        const current = currentSquares[squareId]
        if (!current || current.id !== squareId) return currentSquares

        const nextSquares = currentSquares.slice()
        nextSquares[squareId] = {
          ...current,
          pos: getPos(),
          iteration: current.iteration + 1,
        }

        return nextSquares
      })
    },
    [getPos],
  )

  useEffect(() => {
    const element = containerRef.current
    if (!element || typeof ResizeObserver === 'undefined') return

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: nextWidth, height: nextHeight } = entry.contentRect
        setDimensions((currentDimensions) =>
          currentDimensions.width === nextWidth && currentDimensions.height === nextHeight
            ? currentDimensions
            : { width: nextWidth, height: nextHeight },
        )
        // A new size scatters a fresh set of squares across it (upstream did this in a second effect).
        if (nextWidth && nextHeight) {
          setSquares(
            Array.from({ length: numSquares }, (_, i) => ({
              id: i,
              pos: [Math.floor((Math.random() * nextWidth) / width), Math.floor((Math.random() * nextHeight) / height)],
              iteration: 0,
            })),
          )
        }
      }
    })
    resizeObserver.observe(element)

    return () => resizeObserver.disconnect()
  }, [numSquares, width, height])

  return (
    <svg
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full fill-pearl/10 stroke-pearl/10 text-lustre ${className}`}
      {...props}
    >
      <defs>
        <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse" x={x} y={y}>
          <path d={`M.5 ${height}V.5H${width}`} fill="none" strokeDasharray={strokeDasharray} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
      {!reduced && (
        <svg x={x} y={y} className="overflow-visible">
          {squares.map(({ pos: [squareX, squareY], id, iteration }, index) => (
            <motion.rect
              initial={{ opacity: 0 }}
              animate={{ opacity: maxOpacity }}
              transition={{
                duration,
                repeat: 1,
                delay: index * 0.1,
                repeatType: 'reverse',
                repeatDelay,
              }}
              onAnimationComplete={() => updateSquarePosition(id)}
              key={`${id}-${iteration}`}
              width={width - 1}
              height={height - 1}
              x={squareX * width + 1}
              y={squareY * height + 1}
              fill="currentColor"
              strokeWidth="0"
            />
          ))}
        </svg>
      )}
    </svg>
  )
}
