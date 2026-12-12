import type { ReactNode } from 'react'
import logoPearl from '../assets/evento-logo-pearl.webp'
import AnimatedGridPattern from './AnimatedGridPattern'
import PageTransition from './PageTransition'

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
      <aside className="bg-obsidian-texture relative isolate flex flex-col items-center justify-center gap-lg overflow-hidden px-lg py-xl text-center">
        {/* Grid cells light up in lustre behind the logo, fading out towards the panel's edges. */}
        <AnimatedGridPattern
          numSquares={30}
          maxOpacity={0.25}
          duration={3}
          repeatDelay={1}
          className="-z-10 inset-x-0 inset-y-[-30%] h-[160%] skew-y-12 [mask-image:radial-gradient(420px_circle_at_center,white,transparent)]"
        />
        <h1>
          <img src={logoPearl} alt="Evento" width={1439} height={301} className="h-auto w-40 lg:w-80" />
        </h1>
        <p className="hidden font-display text-display leading-[1.1] tracking-[-0.02em] text-pearl lg:block">
          Book the moment.
        </p>
      </aside>

      <main className="flex items-center justify-center bg-pearl px-md py-xl sm:px-lg">
        {/* Only the form card moves; the obsidian panel stays put between login and register. */}
        <PageTransition className="flex w-full justify-center">
          <section className="w-full max-w-[28rem] rounded-lg bg-pearl-white p-lg shadow-card">
            <h2 className="text-headline font-semibold tracking-[-0.015em]">{title}</h2>
            <p className="mt-xs text-label text-ink-muted">{subtitle}</p>
            <div className="mt-lg">{children}</div>
          </section>
        </PageTransition>
      </main>
    </div>
  )
}
