import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

/** DESIGN.md, motion: reveal-stagger — 320ms, cubic-bezier(0.2, 0, 0, 1), 60ms between items. */
const DURATION_S = 0.32
const EASE = [0.2, 0, 0, 1] as const
const STEP_S = 0.06
/** Items stagger by their place in a row of three, so a card scrolled into view alone never waits long. */
const ROW = 3

/** How long item `index` waits before it rises: 0, 60 or 120ms. */
function delayFor(index: number): number {
  return (index % ROW) * STEP_S
}

interface RevealProps {
  /** Position in the list, so items rise one after another. */
  index?: number
  /** Render as a list item (inside a <ul>) or a plain block. */
  as?: 'li' | 'div'
  className?: string
  children: ReactNode
}

/**
 * Fades an item in and lifts it 8px the first time it scrolls into view. It plays once only;
 * scrolling back up never replays it. With reduced motion it is simply there from the start.
 */
export default function Reveal({ index = 0, as = 'div', className, children }: RevealProps) {
  const reduced = useReducedMotion()
  const Tag = as === 'li' ? motion.li : motion.div
  return (
    <Tag
      className={className}
      initial={reduced ? false : { opacity: 0, y: 8 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: DURATION_S, ease: EASE, delay: delayFor(index) }}
    >
      {children}
    </Tag>
  )
}
