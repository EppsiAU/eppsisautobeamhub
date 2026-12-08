import type { Metadata } from 'next'
import { Eyebrow } from '@/components/ui'
import { ResultsBoard } from '@/components/ResultsBoard'

export const metadata: Metadata = { title: 'Results & Leaderboards' }

export default async function ResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string; view?: string }>
}) {
  const { event, view } = await searchParams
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
      <ResultsBoard key={`${event}-${view}`} initialEvent={event} initialView={view} />
    </div>
  )
}
