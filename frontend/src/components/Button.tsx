import type { ComponentProps } from 'react'
import { buttonClass, type ButtonVariant } from './buttonClass'

type ButtonProps = ComponentProps<'button'> & {
  variant?: ButtonVariant
  /** True while the action this button started is still waiting on the server. Also disables it. */
  busy?: boolean
}

/** A button in one of the DESIGN.md looks. Defaults to type="button" so it never submits a form by accident. */
export default function Button({
  variant = 'primary',
  busy = false,
  disabled,
  type = 'button',
  className = '',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`${buttonClass(variant, { busy })} ${className}`.trim()}
    />
  )
}
