import { useId, type ChangeEvent } from 'react'

interface TextFieldProps {
  label: string
  type: 'text' | 'email' | 'password'
  value: string
  onChange: (value: string) => void
  error?: string
  autoComplete?: string
}

/** A labelled input with its error message underneath, linked for screen readers. */
export default function TextField({ label, type, value, onChange, error, autoComplete }: TextFieldProps) {
  const inputId = useId()
  const errorId = `${inputId}-error`

  return (
    <div className="flex flex-col gap-xs">
      <label htmlFor={inputId} className="text-label font-medium">
        {label}
      </label>
      <input
        id={inputId}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className="h-11 rounded-md border border-pearl-soft bg-pearl-white px-3.5 text-body transition-colors duration-[120ms] ease-out hover:border-ink-muted/40 aria-invalid:border-danger"
      />
      {error && (
        <p id={errorId} className="text-label text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
