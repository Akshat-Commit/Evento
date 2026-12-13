import { useId, useState, type FormEvent, type ReactNode } from 'react'
import type { EventChanges, EventSummary, NewEvent } from '../api/events'
import { CATEGORIES, type Category } from '../events/categories'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { formatCategory } from '../events/format'


/** Same rule as the backend: a file directly inside /posters/, or an https:// address. */
const SITE_POSTER = /^\/posters\/[\w-][\w.-]*$/
const isPosterAddress = (value: string) => {
  if (SITE_POSTER.test(value)) return true
  try {
    return new URL(value).protocol === 'https:'
  } catch {
    return false
  }
}

type Fields = {
  code: string
  name: string
  venue: string
  category: string
  date: string
  time: string
  ticketPrice: string
  seatsAvailable: string
  posterUrl: string
  description: string
}
type FieldErrors = Partial<Record<keyof Fields, string>>

const EMPTY: Fields = {
  code: '',
  name: '',
  venue: '',
  category: '',
  date: '',
  time: '',
  ticketPrice: '',
  seatsAvailable: '',
  posterUrl: '',
  description: '',
}

/** Same limits as the backend (backend/src/shared/limits.ts and events.validation.ts). */
const MAX_DESCRIPTION = 1000
const MAX_TICKET_PRICE = 1_000_000
const MAX_SEATS = 1_000_000
const MAX_POSTER_ADDRESS = 300

/**
 * Checks the form the way the server will, so obvious mistakes are pointed out before sending.
 * The server stays the authority (e.g. on taken codes).
 */
function check(fields: Fields, withSeats: boolean): FieldErrors {
  const errors: FieldErrors = {}
  const required: [keyof Fields, string][] = [
    ['code', 'Code'],
    ['name', 'Name'],
    ['venue', 'Venue'],
    ['category', 'Category'],
    ['date', 'Date'],
    ['time', 'Time'],
  ]
  for (const [key, label] of required) {
    if (!fields[key].trim()) errors[key] = `${label} is required`
  }

  const price = Number(fields.ticketPrice)
  if (fields.ticketPrice.trim() === '') errors.ticketPrice = 'Ticket price is required'
  else if (!Number.isFinite(price) || price < 0) errors.ticketPrice = 'Ticket price must be 0 or more'
  else if (price > MAX_TICKET_PRICE) errors.ticketPrice = `Ticket price must be at most ${MAX_TICKET_PRICE}`

  const seats = Number(fields.seatsAvailable)
  if (!withSeats) {
    // Editing: seats change through Add seats instead.
  } else if (fields.seatsAvailable.trim() === '') errors.seatsAvailable = 'Seats is required'
  else if (!Number.isInteger(seats) || seats < 0) errors.seatsAvailable = 'Seats must be a whole number of 0 or more'
  else if (seats > MAX_SEATS) errors.seatsAvailable = `Seats available must be at most ${MAX_SEATS}`

  const poster = fields.posterUrl.trim()
  if (poster.length > MAX_POSTER_ADDRESS) errors.posterUrl = `Poster address must be at most ${MAX_POSTER_ADDRESS} characters`
  else if (poster && !isPosterAddress(poster)) errors.posterUrl = 'Poster must be a /posters/ image or an https:// address'
  if (fields.description.trim().length > MAX_DESCRIPTION) errors.description = `About must be at most ${MAX_DESCRIPTION} characters`
  return errors
}

/** The request body: trimmed text, numbers, local date and time as an ISO instant, poster and About only if given. */
function toNewEvent(fields: Fields): NewEvent {
  const input: NewEvent = {
    code: fields.code.trim(),
    name: fields.name.trim(),
    venue: fields.venue.trim(),
    category: fields.category as Category,
    // Typed in the admin's own time zone, so "7:00 pm" means 7:00 pm where they are.
    date: new Date(`${fields.date}T${fields.time}`).toISOString(),
    ticketPrice: Number(fields.ticketPrice),
    seatsAvailable: Number(fields.seatsAvailable),
  }
  const poster = fields.posterUrl.trim()
  if (poster) input.posterUrl = poster
  const description = fields.description.trim()
  if (description) input.description = description
  return input
}

/** "2027-04-01" and "18:00" for an ISO instant, in the admin's own time zone (what date and time inputs take). */
function toLocalParts(iso: string): { date: string; time: string } {
  const at = new Date(iso)
  const two = (n: number) => String(n).padStart(2, '0')
  return {
    date: `${at.getFullYear()}-${two(at.getMonth() + 1)}-${two(at.getDate())}`,
    time: `${two(at.getHours())}:${two(at.getMinutes())}`,
  }
}

/** The form filled in with an existing event (seats are not edited here). */
function fieldsOf(event: EventSummary): Fields {
  return {
    code: event.code,
    name: event.name,
    venue: event.venue,
    category: event.category,
    ...toLocalParts(event.date),
    ticketPrice: String(event.ticketPrice),
    seatsAvailable: '',
    posterUrl: event.posterUrl ?? '',
    description: event.description ?? '',
  }
}

/** Only what differs from the saved event; an emptied poster or About becomes null, which removes it. */
function changesFrom(event: EventSummary, fields: Fields): EventChanges {
  const { seatsAvailable: _seats, posterUrl, description, ...edited } = toNewEvent({ ...fields, seatsAvailable: '0' })
  const changes: EventChanges = {}
  for (const key of Object.keys(edited) as (keyof typeof edited)[]) {
    // The form shows minutes only, so an untouched date must not drop the saved seconds.
    const same = key === 'date' ? toMinute(edited.date) === toMinute(event.date) : edited[key] === event[key]
    if (!same) Object.assign(changes, { [key]: edited[key] })
  }
  const poster = posterUrl ?? null
  if (poster !== (event.posterUrl ?? null)) changes.posterUrl = poster
  const about = description ?? null
  if (about !== (event.description ?? null)) changes.description = about
  return changes
}

/** An instant cut down to the minute it falls in. */
const toMinute = (iso: string) => Math.floor(Date.parse(iso) / 60_000)

const inputClass =
  'h-11 w-full rounded-md border border-pearl-soft bg-pearl-white px-3.5 text-body text-primary transition-colors duration-[120ms] ease-out hover:border-ink-muted/40 aria-[invalid=true]:border-danger'

/**
 * Creating: an empty form, and onSubmit gets the whole new event.
 * Editing: the form starts as the event, has no seats field, and onSubmit gets only what changed.
 * Either onSubmit throws (e.g. an ApiError) when the server refuses, and the form shows why.
 */
type EventFormDialogProps = { onClose: () => void } & (
  | { mode: 'create'; onSubmit: (input: NewEvent) => Promise<void> }
  | { mode: 'edit'; event: EventSummary; onSubmit: (changes: EventChanges) => Promise<void> }
)

/** The admin's event form in a dialog (DESIGN.md, Admin). */
export default function EventFormDialog(props: EventFormDialogProps) {
  const { onClose } = props
  const editing = props.mode === 'edit' ? props.event : null
  const title = editing ? `Edit ${editing.name}` : 'New event'
  const [fields, setFields] = useState<Fields>(() => (editing ? fieldsOf(editing) : EMPTY))
  const [errors, setErrors] = useState<FieldErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const id = useId()

  const submit = async (formEvent: FormEvent) => {
    formEvent.preventDefault()
    const found = check(fields, !editing)
    setErrors(found)
    setServerError(null)
    if (Object.keys(found).length > 0) return

    let save: () => Promise<void>
    if (props.mode === 'edit') {
      const changes = changesFrom(props.event, fields)
      if (Object.keys(changes).length === 0) {
        onClose()
        return
      }
      save = () => props.onSubmit(changes)
    } else {
      const input = toNewEvent(fields)
      save = () => props.onSubmit(input)
    }

    setPending(true)
    try {
      await save()
    } catch (caught) {
      setServerError(caught instanceof Error ? caught.message : 'Could not save the event.')
      setPending(false)
    }
  }

  const set = (key: keyof Fields) => (value: string) => setFields((current) => ({ ...current, [key]: value }))

  /** A labelled field with its problem (if any) linked as its description. */
  const field = (key: keyof Fields, label: string, input: (props: Record<string, unknown>) => ReactNode, wide = false) => {
    const inputId = `${id}-${key}`
    const errorId = `${inputId}-error`
    return (
      <div className={`flex flex-col gap-xs ${wide ? 'sm:col-span-2' : ''}`}>
        <label htmlFor={inputId} className="text-label font-medium text-primary">
          {label}
        </label>
        {input({
          id: inputId,
          value: fields[key],
          'aria-invalid': errors[key] ? true : undefined,
          'aria-describedby': errors[key] ? errorId : undefined,
          className: inputClass,
        })}
        {errors[key] && (
          <p id={errorId} className="text-label text-danger">
            {errors[key]}
          </p>
        )}
      </div>
    )
  }

  const text = (key: keyof Fields, type = 'text', extra: Record<string, unknown> = {}) => (props: Record<string, unknown>) => (
    <input type={type} {...props} {...extra} onChange={(e) => set(key)(e.target.value)} />
  )

  return (
    <Modal title={title} eyebrow="Admin" onClose={onClose} locked={pending}>
      <form noValidate onSubmit={submit} className="flex flex-col gap-lg">
        <div className="grid gap-md sm:grid-cols-2">
          {field('code', 'Code', text('code', 'text', { autoCapitalize: 'characters' }))}
          {field('category', 'Category', (props) => (
            <select {...props} onChange={(e) => set('category')(e.target.value)}>
              <option value="">Choose a category</option>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {formatCategory(category)}
                </option>
              ))}
            </select>
          ))}
          {field('name', 'Name', text('name'), true)}
          {field('venue', 'Venue', text('venue'), true)}
          {field('date', 'Date', text('date', 'date'))}
          {field('time', 'Time', text('time', 'time'))}
          {field('ticketPrice', 'Ticket price (₹)', text('ticketPrice', 'number', { min: 0, step: 'any', inputMode: 'decimal' }))}
          {!editing &&
            field('seatsAvailable', 'Seats', text('seatsAvailable', 'number', { min: 0, step: 1, inputMode: 'numeric' }))}
          {field('posterUrl', 'Poster URL (optional)', text('posterUrl', 'text', { placeholder: '/posters/my-event.webp' }), true)}
          {field(
            'description',
            'About (optional)',
            (props) => (
              <textarea
                {...props}
                rows={4}
                maxLength={MAX_DESCRIPTION}
                placeholder="A line or two people see when they book"
                className={`${inputClass} h-auto py-2.5`}
                onChange={(e) => set('description')(e.target.value)}
              />
            ),
            true,
          )}
        </div>

        {serverError && (
          <p role="alert" className="rounded-md bg-danger-soft p-md text-label text-danger">
            {serverError}
          </p>
        )}

        <div className="flex justify-end gap-sm">
          <Button variant="secondary" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button type="submit" busy={pending}>
            {pending ? 'Saving…' : editing ? 'Save changes' : 'Create event'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
