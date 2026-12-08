import type { Metadata } from 'next'
import { listEvents } from '@/lib/events'
import { Eyebrow } from '@/components/ui'
import { EventDirectory } from '@/components/EventDirectory'

export const metadata: Metadata = { title: 'Events' }
export const dynamic = 'force-dynamic'

export default async function EventsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [{ status }, events] = await Promise.all([searchParams, listEvents()])
  const counts = {
    live: events.filter((e) => e.status === 'live').length,
    registration: events.filter((e) => e.status === 'registration').length,
  }
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
      <div className="grid gap-8 border-b border-line pb-10 md:grid-cols-[1.4fr_1fr] md:items-end">
        <div>
          <Eyebrow>Event directory</Eyebrow>
          <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
            Every event.
            <br />
            <span className="text-dust">One calendar.</span>
          </h1>
        </div>
        <dl className="grid grid-cols-3 border border-line">
          {[
            ['Events', events.length],
            ['Running', counts.live],
            ['Open', counts.registration],
          ].map(([k, v]) => (
            <div key={k} className="border-r border-line p-4 last:border-r-0">
              <dt className="font-mono text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
              <dd className="mt-1 font-display text-4xl font-black tabular">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <EventDirectory key={status ?? 'all'} events={events} initialStatus={status} />
    </div>
  )
}
