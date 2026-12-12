import { useId } from 'react'
import { useAuth } from '../auth/useAuth'
import Button from '../components/Button'

/**
 * Settings (DESIGN.md, Settings): the signed-in account's details, read-only, and Log out.
 * Changing name, email or password would need new server endpoints, so it is not offered yet.
 */
export default function SettingsPage() {
  const { session, logout } = useAuth()
  const accountId = useId()
  const user = session?.user
  if (!user) return null

  const rows: [string, string][] = [
    ['Name', user.name],
    ['Email', user.email],
    ['Role', user.role === 'ADMIN' ? 'Admin' : 'User'],
  ]

  return (
    <main className="mx-auto flex w-full max-w-[40rem] flex-col gap-lg px-md py-xl sm:px-lg">
      <div className="flex flex-col gap-xs">
        <p className="font-eyebrow text-eyebrow uppercase tracking-[0.14em] text-ink-muted">Your account</p>
        <h1 className="text-headline font-semibold text-primary">Settings</h1>
      </div>

      <section aria-labelledby={accountId} className="flex flex-col gap-md rounded-lg bg-pearl-white p-lg shadow-card">
        <h2 id={accountId} className="text-title font-semibold text-primary">
          Account
        </h2>
        <dl className="flex flex-col">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-wrap items-baseline justify-between gap-sm border-b border-pearl-soft py-sm last:border-b-0">
              <dt className="text-label text-ink-muted">{label}</dt>
              <dd className="min-w-0 truncate text-body text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={logout}>
            Log out
          </Button>
        </div>
      </section>
    </main>
  )
}
