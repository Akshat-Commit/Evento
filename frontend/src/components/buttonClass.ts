/**
 * Button looks from DESIGN.md. All are 44px tall, label type, rounded-md:
 * - primary: obsidian with pearl text (button-primary), the one main action in a place
 * - secondary: pearl-soft fill (button-secondary), the quieter choice next to a primary
 * - ghost: no fill until hover, for a low-key way out such as Cancel in an inline form
 * - danger: red fill (button-danger), for actions that destroy something
 * - onDark: pearl on obsidian (button-on-dark), the call to action on the dark spotlight
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'onDark'

const base =
  'inline-flex h-11 items-center justify-center gap-2 rounded-md text-label font-medium transition duration-[120ms] ease-out'

const looks: Record<ButtonVariant, { idle: string; disabled: string }> = {
  primary: {
    idle: 'bg-primary px-5 text-pearl hover:bg-obsidian-hover',
    disabled: 'disabled:cursor-not-allowed disabled:bg-pearl-soft disabled:text-ink-muted',
  },
  secondary: {
    idle: 'bg-pearl-soft px-4 text-primary hover:brightness-95',
    disabled: 'disabled:cursor-not-allowed',
  },
  ghost: {
    idle: 'px-3 text-ink-muted hover:bg-pearl-soft hover:text-primary',
    disabled: 'disabled:cursor-not-allowed',
  },
  danger: {
    idle: 'bg-danger px-5 text-pearl-white hover:brightness-90',
    disabled: 'disabled:cursor-not-allowed disabled:opacity-50',
  },
  onDark: {
    idle: 'focus-on-dark bg-pearl px-5 text-primary shadow-card hover:bg-pearl-soft',
    disabled: 'disabled:cursor-not-allowed disabled:bg-obsidian-raised disabled:text-pearl-muted',
  },
}

/** While busy the button keeps its colours, dims a little and shows a wait cursor. */
const busyLook = 'cursor-wait opacity-70'

/**
 * The class string for a button look. <Button> uses it; use it directly on a router Link
 * that should look like a button.
 */
export function buttonClass(variant: ButtonVariant = 'primary', { busy = false } = {}): string {
  const look = looks[variant]
  return `${base} ${look.idle} ${busy ? busyLook : look.disabled}`
}
