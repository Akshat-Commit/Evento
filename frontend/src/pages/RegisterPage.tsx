import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { registerUser } from '../api/auth'
import AuthLayout from '../components/AuthLayout'
import Button from '../components/Button'
import FormError from '../components/FormError'
import TextField from '../components/TextField'
import { validateRegister, type RegisterErrors } from './registerValidation'

export const ACCOUNT_CREATED_NOTICE = 'Account created. Please log in.'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterErrors>({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const input = { name: name.trim(), email: email.trim(), password }
    const errors = validateRegister(input)
    setFieldErrors(errors)
    setServerError('')
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    try {
      await registerUser(input)
      navigate('/login', { state: { notice: ACCOUNT_CREATED_NOTICE } })
    } catch (error) {
      setServerError(error instanceof Error ? error.message : 'Something went wrong')
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Sign up to book tickets for upcoming events.">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-md">
        {serverError && <FormError message={serverError} />}
        <TextField label="Name" type="text" autoComplete="name" value={name} onChange={setName} error={fieldErrors.name} />
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} error={fieldErrors.email} />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
          error={fieldErrors.password}
        />
        <Button type="submit" disabled={submitting} className="mt-sm w-full">
          {submitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>
      <p className="mt-lg text-center text-label text-ink-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary underline underline-offset-4">
          Log in
        </Link>
      </p>
    </AuthLayout>
  )
}
