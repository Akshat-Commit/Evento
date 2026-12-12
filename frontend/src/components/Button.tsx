import type { ButtonHTMLAttributes } from 'react'

/** The primary obsidian button (DESIGN.md, button-primary): 44px tall, full width in forms. */
export default function Button({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`h-11 rounded-md bg-primary px-5 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover disabled:cursor-not-allowed disabled:bg-pearl-soft disabled:text-ink-muted ${className}`}
    />
  )
}
