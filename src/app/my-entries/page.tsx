import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Undo2 } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { entriesForUser } from '@/lib/entries'
import { fmtRange } from '@/lib/format'
import { teamColor, type EventStatus } from '@/lib/fixtures'
import { withdrawEntry } from '@/app/actions/entries'
import { Eyebrow, StatusBadge, TeamSwatch } from '@/components/ui'
import { EntryStatusBadge } from '@/components/EntryStatusBadge'
import { ConfirmButton } from '@/components/ConfirmButton'

export const metadata: Metadata = { title: 'My entries' }
export const dynamic = 'force-dynamic'

export default async function MyEntriesPage() {
  const user = await requireUser('/my-entries')
  const entries = await entriesForUser(user.id)

  return (
    <div className="mx-auto max-w-7xl px-5 pt-16 md:px-8">
      <Eyebrow>Registration</Eyebrow>
      <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
        My <span className="text-dust">entries</span>
      </h1>
      <p className="mt-5 max-w-xl text-dust">
        Every event you’ve entered. Change your car or team from the event page while registration is open, or withdraw
        to give your place back.
      </p>

      {entries.length === 0 ? (
        <div className="mt-10 border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No entries yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-dust">
            Find an event with registration open and enter from its page.
          </p>
          <Link href="/events?status=registration" className="mt-6 inline-block border border-paper/40 px-4 py-2 text-sm hover:border-paper">
            Events open for entry
          </Link>
        </div>
      ) : (
        <ul className="mt-10 border-t border-line">
          {entries.map((x) => (
            <li key={x.id} className="grid gap-4 border-b border-line py-6 md:grid-cols-[1fr_auto] md:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={x.eventStatus as EventStatus} />
                  <EntryStatusBadge status={x.status} />
                </div>
                <Link
                  href={`/events/${x.slug}`}
                  className="mt-2 inline-block font-display text-3xl font-extrabold uppercase leading-none hover:text-signal"
                >
                  {x.eventName}
                </Link>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-dust">
                  <span className="font-mono text-xs tabular">{fmtRange(x.startDate, x.endDate)}</span>
                  <span>{x.car}</span>
                  <span className="flex items-center gap-1.5">
                    {x.team && <TeamSwatch color={teamColor(x.team)} className="h-3" />}
                    {x.team || 'Privateer'}
                  </span>
                </p>
                {x.reviewNote && (
                  <p className="mt-2 border-l-2 border-red/60 pl-3 text-sm text-dust">
                    <span className="text-smoke">From the organisers: </span>
                    {x.reviewNote}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/events/${x.slug}`}
                  className="flex items-center gap-1.5 border border-line px-3 py-2 text-sm text-dust hover:border-dust hover:text-paper"
                >
                  Event page <ArrowUpRight className="size-4" />
                </Link>
                {x.status !== 'rejected' && x.eventStatus !== 'completed' && (
                  <form action={withdrawEntry}>
                    <input type="hidden" name="entryId" value={x.id} />
                    <ConfirmButton
                      message={`Withdraw from ${x.eventName}? Your place goes back to the pool.`}
                      className="flex items-center gap-1.5 border border-line px-3 py-2 text-sm text-dust hover:border-red hover:text-red"
                    >
                      <Undo2 className="size-4" /> Withdraw
                    </ConfirmButton>
                  </form>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
