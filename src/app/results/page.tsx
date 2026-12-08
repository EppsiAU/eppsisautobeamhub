import type { Metadata } from 'next'
import { Eyebrow } from '@/components/ui'
import { ResultsBoard } from '@/components/ResultsBoard'
import { listEvents } from '@/lib/events'
import { eventsWithResults } from '@/lib/fixtures'

export const metadata: Metadata = { title: 'Results & Leaderboards' }
export const dynamic = 'force-dynamic'

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; view?: string }>
}) {
  const [{ event, view }, events] = await Promise.all([searchParams, listEvents()])
  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
      <Eyebrow>Results & leaderboards</Eyebrow>
      <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
        Timing <span className="text-dust">sheets</span>
      </h1>
      <p className="mt-5 max-w-xl text-dust">
        Race classifications, championship standings and all-time rankings. Points: 25-18-15-12-10-8-6-4-2-1, plus one
        for fastest lap inside the top ten. Endurance events score double.
      </p>
      {eventsWithResults(events).length ? (
        <ResultsBoard key={`${event}-${view}`} events={events} initialEvent={event} initialView={view} />
      ) : (
        <div className="mt-10 border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No results yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-dust">
            Classifications, championship standings and all-time rankings appear here once the first race results are
            published.
          </p>
        </div>
      )}
    </div>
  )
}
