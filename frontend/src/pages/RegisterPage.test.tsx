import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { registerUser } from '../api/auth'
import { ApiError } from '../api/client'
import { renderRoute } from '../test/renderRoute'

vi.mock('../api/auth')

describe('Register page', () => {
  afterEach(() => {
    vi.resetAllMocks()
  })

  const fillForm = async (name: string, email: string, password: string) => {
    const user = userEvent.setup()
    if (name) await user.type(screen.getByLabelText('Name'), name)
    if (email) await user.type(screen.getByLabelText('Email'), email)
    if (password) await user.type(screen.getByLabelText('Password'), password)
    await user.click(screen.getByRole('button', { name: 'Create account' }))
  }

  it('registers the visitor and takes them to login with a success message', async () => {
    vi.mocked(registerUser).mockResolvedValue({ id: 1, name: 'Asha', email: 'asha@example.com', role: 'USER' })
    renderRoute('/register')

    await fillForm('Asha', 'asha@example.com', 'secret123')

    expect(registerUser).toHaveBeenCalledWith({ name: 'Asha', email: 'asha@example.com', password: 'secret123' })
    expect(await screen.findByRole('heading', { name: 'Log in' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Account created. Please log in.')
  })

  it.each([
    ['an empty name', '', 'asha@example.com', 'secret123', 'Name is required'],
    ['an invalid email', 'Asha', 'not-an-email', 'secret123', 'Enter a valid email address'],
    ['a password under 8 characters', 'Asha', 'asha@example.com', 'short', 'Password must be at least 8 characters'],
  ])('shows an inline message for %s without calling the API', async (_case, name, email, password, message) => {
    renderRoute('/register')

    await fillForm(name, email, password)

    expect(await screen.findByText(message)).toBeInTheDocument()
    expect(registerUser).not.toHaveBeenCalled()
  })

  it("shows the server's error message", async () => {
    vi.mocked(registerUser).mockRejectedValue(new ApiError('Email is already registered', 409))
    renderRoute('/register')

    await fillForm('Asha', 'asha@example.com', 'secret123')

    expect(await screen.findByRole('alert')).toHaveTextContent('Email is already registered')
  })

  it('disables the button and shows a busy label while the request is in flight', async () => {
    vi.mocked(registerUser).mockReturnValue(new Promise(() => {}))
    renderRoute('/register')

    await fillForm('Asha', 'asha@example.com', 'secret123')

    const button = screen.getByRole('button', { name: 'Creating account…' })
    expect(button).toBeDisabled()
  })

  it('gives every field a visible label linked to its input', () => {
    renderRoute('/register')

    expect(screen.getByLabelText('Name')).toHaveAttribute('type', 'text')
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email')
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })
})

describe('Register page navigation', () => {
  it('links to the login page for visitors who already have an account', async () => {
    renderRoute('/register')

    await userEvent.setup().click(screen.getByRole('link', { name: 'Log in' }))

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Log in' })).toBeInTheDocument())
  })
})
