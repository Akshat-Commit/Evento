import type { ReactNode } from 'react'

interface SkeletonBlockProps {
  /** Size and shape, e.g. "h-4 w-2/3"; a rounded-* class replaces the default corners. */
  className?: string
  /** "dark" for blocks on obsidian (DESIGN.md, skeleton-on-dark). */
  tone?: 'light' | 'dark'
}

/**
 * One grey placeholder block (DESIGN.md, skeleton). It pulses slowly, and holds still
 * when the visitor asks for reduced motion.
 */
export function SkeletonBlock({ className = '', tone = 'light' }: SkeletonBlockProps) {
  const fill = tone === 'dark' ? 'bg-obsidian-raised' : 'bg-pearl-soft'
  // rounded-sm unless the caller picked its own corners (a button, a pill, a poster frame).
  const corners = /\brounded/.test(className) ? '' : 'rounded-sm'
  return <div className={`${corners} ${fill} motion-safe:animate-pulse ${className}`.trim()} />
}

interface LoadingPlaceholderProps {
  /** What screen readers hear, e.g. "Loading events…". */
  label: string
  /** The skeleton shapes; they are hidden from screen readers. */
  children: ReactNode
  /** Layout for the shapes, e.g. the same grid the real items use. */
  className?: string
}

/** Skeleton shapes plus one status line, so screen readers hear the label instead of empty boxes. */
export function LoadingPlaceholder({ label, children, className = '' }: LoadingPlaceholderProps) {
  return (
    <div role="status">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  )
}
