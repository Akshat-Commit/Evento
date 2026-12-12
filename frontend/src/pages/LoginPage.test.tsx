import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loginUser } from '../api/auth'
import { ApiError } from '../api/client'
import { renderRoute } from '../test/renderRoute'

vi.mock('../api/auth')
// These tests land on the dashboard; a plain (never reset) fake keeps its event list empty.
vi.mock('../api/events', () => ({ listUpcomingEvents: () => Promise.resolve([]) }))

describe('Login page', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  const logIn = async (email: string, password: string) => {
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Email'), email)
    await user.type(screen.getByLabelText('Password'), password)
    await user.click(screen.getByRole('button', { name: 'Log in' }))
  }

  it('logs the visitor in and takes them to the events dashboard', async () => {
    vi.mocked(loginUser).mockResolvedValue({
      token: 'jwt-token',
      user: { id: 1, name: 'Asha', email: 'asha@example.com', role: 'USER' },
    })
    renderRoute('/login')

    await logIn('asha@example.com', 'secret123')

    expect(loginUser).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
  })

  it('shows "Invalid email or password" when the server rejects the credentials', async () => {
    vi.mocked(loginUser).mockRejectedValue(new ApiError('Invalid email or password', 401))
    renderRoute('/login')

    await logIn('asha@example.com', 'wrong-password')

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
  })

  it('disables the button and shows a busy label while the request is in flight', async () => {
    vi.mocked(loginUser).mockReturnValue(new Promise(() => {}))
    renderRoute('/login')

    await logIn('asha@example.com', 'secret123')

    expect(screen.getByRole('button', { name: 'Logging in…' })).toBeDisabled()
  })

  it('gives every field a visible label linked to its input', () => {
    renderRoute('/login')

    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })

  it('shows the Evento logo as the page heading', () => {
    renderRoute('/login')

    expect(screen.getByRole('heading', { level: 1, name: 'Evento' })).toBeInTheDocument()
  })
})
