import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

/** DESIGN.md, motion: surface-enter — 240ms, cubic-bezier(0.2, 0, 0, 1). */
const DURATION_S = 0.24
const EASE = [0.2, 0, 0, 1] as const

interface PageTransitionProps {
  children: ReactNode
  className?: string
}

/**
 * A new page fades in and settles 4px upward as it arrives. Enter only: the old page leaves
 * at once, so nothing waits on an exit and routes render straight away. With reduced motion
 * the page simply appears.
 */
export default function PageTransition({ children, className }: PageTransitionProps) {
  const reduced = useReducedMotion()
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: DURATION_S, ease: EASE }}
    >
      {children}
    </motion.div>
  )
}
