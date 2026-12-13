import { useState } from 'react'
import type { EventSummary } from '../api/events'
import Button from '../components/Button'
import Modal from '../components/Modal'
import { formatEventDate, formatEventTime } from '../events/format'

interface DeleteEventDialogProps {
  event: EventSummary
  /** Deletes the event; throws (e.g. an ApiError) when the server refuses, and the dialog shows why. */
  onConfirm: () => Promise<void>
  onClose: () => void
}

/**
 * Asks before deleting an event (DESIGN.md, Admin). "Keep event" comes first, so it is the focused,
 * safe choice; "Delete event" is the danger button. The server refuses while the event has confirmed
 * bookings, and its reason is shown here.
 */
export default function DeleteEventDialog({ event, onConfirm, onClose }: DeleteEventDialogProps) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirm = async () => {
    setPending(true)
    setError(null)
    try {
      await onConfirm()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not delete the event.')
      setPending(false)
    }
  }

  return (
    <Modal size="sm" eyebrow="Admin" title={`Delete ${event.name}?`} onClose={onClose} locked={pending}>
      <p className="text-body text-ink-muted">
        {`${event.name} on ${formatEventDate(event.date)} · ${formatEventTime(event.date)} will be removed, along with any cancelled bookings for it. `}
        <strong className="font-medium text-primary">This cannot be undone.</strong>
      </p>

      {error && (
        <p role="alert" className="rounded-md bg-danger-soft p-md text-label text-danger">
          {error}
        </p>
      )}

      <div className="flex justify-end gap-sm">
        <Button variant="secondary" onClick={onClose} disabled={pending}>
          Keep event
        </Button>
        <Button variant="danger" busy={pending} onClick={confirm}>
          {pending ? 'Deleting…' : 'Delete event'}
        </Button>
      </div>
    </Modal>
  )
}
