import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]'

interface ModalProps {
  title: string
  onClose: () => void
  children: ReactNode
  /** Optional line above the title, in the eyebrow style. */
  eyebrow?: string
  /** Optional line under the title, in muted body text (e.g. the venue). */
  subtitle?: string
  /** "sm" for short dialogs such as booking (28rem); "md" (36rem) by default for forms. */
  size?: 'sm' | 'md'
}

/**
 * A pearl-white dialog over a blurred obsidian backdrop (DESIGN.md, dialog). Focus moves into it when it
 * opens and stays inside; Escape or a click on the backdrop closes it; the page behind does not scroll.
 * The opener is responsible for putting focus back where it was.
 */
export default function Modal({ title, onClose, children, eyebrow, subtitle, size = 'md' }: ModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  const titleId = useId()

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    const closeOnEscape = (keyEvent: globalThis.KeyboardEvent) => {
      if (keyEvent.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [onClose])

  // Tab and Shift+Tab wrap around inside the dialog.
  const trapTab = (keyEvent: KeyboardEvent<HTMLDivElement>) => {
    if (keyEvent.key !== 'Tab' || !panel.current) return
    const focusable = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (keyEvent.shiftKey && document.activeElement === first) {
      keyEvent.preventDefault()
      last?.focus()
    } else if (!keyEvent.shiftKey && document.activeElement === last) {
      keyEvent.preventDefault()
      first?.focus()
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-end overflow-y-auto bg-primary/60 p-md backdrop-blur-sm sm:place-items-center"
      onMouseDown={(mouseEvent) => mouseEvent.target === mouseEvent.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={trapTab}
        className={`animate-rise flex w-full ${size === 'sm' ? 'max-w-[28rem]' : 'max-w-[36rem]'} flex-col gap-lg rounded-lg bg-pearl-white p-lg shadow-card`}
      >
        <div className="flex flex-col gap-xs">
          {eyebrow && <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">{eyebrow}</p>}
          <h2 id={titleId} className="text-headline font-semibold text-primary">
            {title}
          </h2>
          {subtitle && <p className="text-body text-ink-muted">{subtitle}</p>}
        </div>
        {children}
      </div>
    </div>
  )
}
