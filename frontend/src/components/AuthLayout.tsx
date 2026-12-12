import type { ReactNode } from 'react'
import logoPearl from '../assets/evento-logo-pearl.webp'

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
}

/**
 * Split screen for login and register (DESIGN.md, Layout): a textured obsidian panel with the
 * logo, and the pearl form card. On phones the obsidian panel shrinks to a band on top.
 */
export default function AuthLayout({ title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="bg-obsidian-texture flex flex-col justify-center gap-lg px-lg py-xl lg:px-2xl">
        <h1>
          <img src={logoPearl} alt="Evento" width={1628} height={540} className="h-auto w-36 lg:w-80" />
        </h1>
        <p className="hidden font-display text-display leading-[1.05] text-pearl italic lg:block">
          Book the moment.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-pearl px-md py-xl sm:px-lg">
        <section className="w-full max-w-[28rem] rounded-lg bg-pearl-white p-lg shadow-card">
          <h2 className="text-headline font-semibold tracking-[-0.015em]">{title}</h2>
          <p className="mt-xs text-label text-ink-muted">{subtitle}</p>
          <div className="mt-lg">{children}</div>
        </section>
      </main>
    </div>
  )
}
