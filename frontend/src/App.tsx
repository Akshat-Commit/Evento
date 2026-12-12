import logoPearl from './assets/evento-logo-pearl.webp'

/** The Evento single-page app. Built up page by page from slice F1 onwards. */
export default function App() {
  return (
    <main className="bg-obsidian-texture flex min-h-screen items-center justify-center px-md">
      <h1>
        <img src={logoPearl} alt="Evento" width={1628} height={540} className="h-auto w-64 sm:w-96" />
      </h1>
    </main>
  )
}
