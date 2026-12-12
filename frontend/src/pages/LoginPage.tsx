import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { loginUser } from '../api/auth'
import { useAuth } from '../auth/useAuth'
import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import FormError from '../components/FormError'
import TextField from '../components/TextField'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()
  // A message passed on by another page, e.g. "Account created" after registering.
  const notice = (useLocation().state as { notice?: string } | null)?.notice
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setServerError('')
    setSubmitting(true)
    try {
      login(await loginUser({ email: email.trim(), password }))
      navigate('/events', { replace: true })
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Log in" subtitle="Welcome back. Log in to see upcoming events.">
      <form onSubmit={handleSubmit} className="flex flex-col gap-md">
        {notice && (
          <p role="status" className="rounded-md bg-success-soft px-md py-sm text-label text-success">
            {notice}
          </p>
        )}
        {serverError && <FormError message={serverError} />}
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} />
        <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} />
        <Button type="submit" disabled={submitting} className="mt-sm w-full">
          {submitting ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
      <p className="mt-lg text-center text-label text-ink-muted">
        No account yet?{' '}
        <Link to="/register" className="font-medium text-primary underline underline-offset-4">
          Create one
        </Link>
      </p>
    </AuthLayout>
  )
}
