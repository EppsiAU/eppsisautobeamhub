import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { asc } from 'drizzle-orm'
import { ArrowLeft, ArrowUpRight, Pencil } from 'lucide-react'
import { db } from '../../../../../../db'
import { users } from '../../../../../../db/schema'
import { requireEventManager } from '@/lib/auth'
import { activeEntriesFor } from '@/lib/entries'
import { teamNames } from '@/lib/teams'
import { getEventResultsForEdit } from '@/lib/events'
import { POINTS_STD } from '@/lib/fixtures'
import { ResultsEditor } from '@/components/admin/ResultsEditor'

export const metadata: Metadata = { title: 'Results · Admin' }
export const dynamic = 'force-dynamic'

export default async function EventResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const num = Number(id)
  await requireEventManager(num, `/admin/events/${id}/results`)
  const [found, accounts, entries, teams] = await Promise.all([
    Number.isInteger(num) && num > 0 ? getEventResultsForEdit(num) : undefined,
    db
      .select({ id: users.id, username: users.username, displayName: users.displayName, nationality: users.nationality })
      .from(users)
      .orderBy(asc(users.displayName)),
    activeEntriesFor([num]),
    teamNames(),
  ])
  if (!found) notFound()
  const { event: e, rounds } = found
  const published = rounds.filter((r) => r.resultsPublished).length

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All events
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <Link href={`/admin/events/${e.id}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-paper">
            <Pencil className="size-4" /> Edit event & schedule
          </Link>
          <Link href={`/results?event=${e.slug}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
            Public standings <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.22em] text-signal">Results</p>
      <h1 className="mt-2 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">{e.name}</h1>
      <p className="mt-3 max-w-2xl text-dust">
        {published} of {rounds.length} round{rounds.length === 1 ? '' : 's'} published. Points{' '}
        {e.pointsMultiplier > 1 ? '(double) ' : ''}
        {POINTS_STD.map((p) => p * e.pointsMultiplier).join('-')}, plus one for fastest lap inside the top ten. Link a
        driver to their account so the result follows them, or type a name for drivers without one.
      </p>
      <ResultsEditor
        key={e.id}
        pointsSystem={POINTS_STD.map((p) => p * e.pointsMultiplier)}
        accounts={accounts}
        teamNames={teams}
        entryList={entries
          .filter((x) => x.status === 'approved')
          .map((x) => ({ userId: x.userId, team: x.team, car: x.car }))}
        rounds={rounds.map((r) => ({
          id: r.id,
          round: r.round,
          name: r.name,
          venue: r.venue,
          date: r.date,
          laps: r.laps,
          completed: r.status === 'completed',
          published: r.resultsPublished,
          results: r.results.map((x) => ({
            userId: x.userId,
            driverName: x.driverName,
            nationality: x.nationality,
            team: x.team,
            car: x.car,
            status: x.status,
            timeMs: x.timeMs,
            lapsDown: x.lapsDown,
            fastestLapMs: x.fastestLapMs,
          })),
        }))}
      />
    </div>
  )
}
