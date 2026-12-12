import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type FocusEvent, type ReactNode } from 'react'
import { ToastContext } from './toastContext'

/** How long a toast stays when nobody is pointing at or focused on it. */
const LIFETIME_MS = 6000
/** Older toasts are dropped beyond this many. */
const MAX_TOASTS = 3
/** DESIGN.md, motion: surface-enter (240ms) and surface-exit (160ms). */
const ENTER = { duration: 0.24, ease: [0.2, 0, 0, 1] as const }
const EXIT = { duration: 0.16, ease: [0.3, 0, 1, 1] as const }

interface Toast {
  id: number
  message: string
}

interface ToastCardProps {
  toast: Toast
  onDismiss: (id: number) => void
}

/** One toast (DESIGN.md, toast): success dot, the message, and a quiet × to dismiss it. */
function ToastCard({ toast, onDismiss }: ToastCardProps) {
  // False while the toast is animating out: it is then no longer a status, so it is not read again.
  const isPresent = useIsPresent()
  const reduced = useReducedMotion()
  const [paused, setPaused] = useState(false)

  // Leaves after LIFETIME_MS; pointing at it or focusing it pauses the wait, leaving starts it again.
  useEffect(() => {
    if (paused || !isPresent) return
    const timer = window.setTimeout(() => onDismiss(toast.id), LIFETIME_MS)
    return () => window.clearTimeout(timer)
  }, [paused, isPresent, toast.id, onDismiss])

  const resumeOnBlur = (event: FocusEvent<HTMLElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false)
  }

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, transition: ENTER }}
      exit={reduced ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 8, transition: EXIT }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={resumeOnBlur}
      className="pointer-events-auto flex w-full items-center gap-sm rounded-md bg-pearl-white py-xs pr-xs pl-md text-label text-primary shadow-card"
    >
      <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success" />
      <p role={isPresent ? 'status' : undefined} className="flex-1 py-sm">
        {toast.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => onDismiss(toast.id)}
        className="grid size-11 shrink-0 place-items-center rounded-full text-ink-muted transition-colors duration-[120ms] ease-out hover:bg-pearl-soft hover:text-primary"
      >
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" className="size-4">
          <path d="M4 4l8 8M12 4l-8 8" strokeLinecap="round" />
        </svg>
      </button>
    </motion.div>
  )
}

/**
 * Gives its children useToast() and shows the toasts in a stack at the bottom right
 * (bottom, full width on phones), newest last, at most three.
 */
export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])
  const nextId = useRef(0)

  const dismiss = useCallback((id: number) => setToasts((current) => current.filter((toast) => toast.id !== id)), [])
  const show = useCallback((message: string) => {
    nextId.current += 1
    const toast = { id: nextId.current, message }
    setToasts((current) => [...current, toast].slice(-MAX_TOASTS))
  }, [])
  const api = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col gap-sm p-md sm:left-auto sm:w-[24rem]">
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}
