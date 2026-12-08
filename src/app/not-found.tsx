import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-7xl flex-col items-start px-5 py-32 md:px-8">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-signal">Off track · 404</p>
      <h1 className="mt-4 font-display text-7xl font-black uppercase leading-none md:text-9xl">Run-off area</h1>
      <p className="mt-5 max-w-md text-dust">That page isn&apos;t on the calendar. Rejoin the circuit from the event directory.</p>
      <Link href="/events" className="mt-8 bg-signal px-6 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink hover:bg-paper">
        Event directory
      </Link>
    </div>
  )
}
