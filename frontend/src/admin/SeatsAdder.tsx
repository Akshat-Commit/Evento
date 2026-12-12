import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { addSeats, type EventSummary } from '../api/events'

const SEATS_ERROR = 'Seats to add must be a whole number of 1 or more'

interface SeatsAdderProps {
  event: EventSummary
  token: string
  onAdded: (event: EventSummary, seats: number) => void
  onCancel: () => void
}

/** A small inline form in an event's row: how many seats to put on sale, then Add (DESIGN.md, Admin). */
export default function SeatsAdder({ event, token, onAdded, onCancel }: SeatsAdderProps) {
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()

  useEffect(() => input.current?.focus(), [])

  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    const seats = Number(value)
    setServerError(null)
    if (value.trim() === '' || !Number.isInteger(seats) || seats < 1) {
      setError(SEATS_ERROR)
      return
    }
    setError(null)
    setPending(true)
    try {
      onAdded(await addSeats(token, event.id, seats), seats)
    } catch (caught) {
      setServerError(caught instanceof Error ? caught.message : 'Could not add seats.')
      setPending(false)
    }
  }

  return (
    <form noValidate onSubmit={submit} className="flex flex-col items-end gap-xs">
      <div className="flex items-center gap-xs">
        <label htmlFor={`${id}-seats`} className="sr-only">
          {`Seats to add to ${event.name}`}
        </label>
        <input
          ref={input}
          id={`${id}-seats`}
          type="number"
          min={1}
          step={1}
          inputMode="numeric"
          placeholder="Seats"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && onCancel()}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className="font-numeric h-11 w-24 rounded-md border border-pearl-soft bg-pearl-white px-3 text-label text-primary aria-[invalid=true]:border-danger"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-11 rounded-md bg-primary px-4 text-label font-medium text-pearl transition-colors duration-[120ms] ease-out hover:bg-obsidian-hover disabled:cursor-wait disabled:opacity-70"
        >
          {pending ? 'Adding…' : 'Add'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="h-11 rounded-md px-3 text-label font-medium text-ink-muted transition-colors duration-[120ms] ease-out hover:bg-pearl-soft hover:text-primary"
        >
          Cancel
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="text-caption text-danger">
          {error}
        </p>
      )}
      {serverError && (
        <p role="alert" className="text-caption text-danger">
          {serverError}
        </p>
      )}
    </form>
  )
}
