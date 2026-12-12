import { act, fireEvent, render, screen, waitForElementToBeRemoved } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import ToastProvider from './ToastProvider'
import { useToast } from './useToast'

/** A button that shows `message` as a toast, standing in for a page that just finished an action. */
function ShowButton({ message }: { message: string }) {
  const { show } = useToast()
  return (
    <button type="button" onClick={() => show(message)}>
      {`Show ${message}`}
    </button>
  )
}

function renderToasts(...messages: string[]) {
  render(
    <ToastProvider>
      {messages.map((message) => (
        <ShowButton key={message} message={message} />
      ))}
    </ToastProvider>,
  )
  return (message: string) => fireEvent.click(screen.getByRole('button', { name: `Show ${message}` }))
}

/** Fake clock for the 6-second wait; Date stays faked as in setup.ts. */
const useFakeClock = () => vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] })

/** Runs the fake clock forward inside act(), so React applies what the timers changed. */
function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

describe('Toasts', () => {
  it('shows the message as a status that screen readers announce', () => {
    const show = renderToasts('Saved Winter Gala.')

    show('Saved Winter Gala.')

    expect(screen.getByRole('status')).toHaveTextContent('Saved Winter Gala.')
  })

  it('goes away by itself after 6 seconds', async () => {
    useFakeClock()
    const show = renderToasts('Saved Winter Gala.')
    show('Saved Winter Gala.')

    advance(5999)
    expect(screen.getByRole('status')).toBeInTheDocument()

    advance(1)
    vi.useRealTimers()
    await waitForElementToBeRemoved(() => screen.queryByRole('status'))
  })

  it('waits while the pointer is on it, then leaves 6 seconds after the pointer moves away', async () => {
    useFakeClock()
    const show = renderToasts('Saved Winter Gala.')
    show('Saved Winter Gala.')

    fireEvent.mouseEnter(screen.getByRole('status').parentElement!)
    advance(20000)
    expect(screen.getByRole('status')).toBeInTheDocument()

    fireEvent.mouseLeave(screen.getByRole('status').parentElement!)
    advance(6000)
    vi.useRealTimers()
    await waitForElementToBeRemoved(() => screen.queryByRole('status'))
  })

  it('can be dismissed at once', async () => {
    const show = renderToasts('Saved Winter Gala.')
    show('Saved Winter Gala.')

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }))

    await waitForElementToBeRemoved(() => screen.queryByRole('status'))
  })

  it('keeps at most three, dropping the oldest', () => {
    const show = renderToasts('First.', 'Second.', 'Third.', 'Fourth.')

    show('First.')
    show('Second.')
    show('Third.')
    show('Fourth.')

    const messages = screen.getAllByRole('status').map((status) => status.textContent)
    expect(messages).toEqual(['Second.', 'Third.', 'Fourth.'])
  })
})
