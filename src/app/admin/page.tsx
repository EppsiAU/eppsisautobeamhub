import Link from 'next/link'
import { ArrowUpRight, CalendarPlus, Pencil, Trophy } from 'lucide-react'
import { listEvents } from '@/lib/events'
import { fmtRange } from '@/lib/format'
import { StatusBadge } from '@/components/ui'
import { FormMessage } from '@/components/admin/fields'

import { requireAdmin } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>
}) {
  await requireAdmin()
  const [{ saved, deleted }, events] = await Promise.all([searchParams, listEvents()])
  const savedEvent = saved ? events.find((e) => String(e.id) === saved) : undefined
  const sorted = [...events].sort((a, b) => b.start.localeCompare(a.start))

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
            Events <span className="text-dust">desk</span>
          </h1>
          <p className="mt-3 max-w-xl text-dust">Create events, edit their details and schedules, enter race results, or take events down.</p>
        </div>
        <Link
          href="/admin/events/new"
          className="flex items-center gap-2 bg-signal px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
        >
          <CalendarPlus className="size-5" /> New event
        </Link>
      </div>

      <div className="mt-6 space-y-2">
        {savedEvent && (
          <FormMessage
            ok={`Saved “${savedEvent.name}”. It's live at /events/${savedEvent.slug}.`}
          />
        )}
        {deleted && <FormMessage ok="Event deleted." />}
      </div>

      {sorted.length === 0 ? (
        <div className="mt-8 flex flex-col items-center border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No events yet</p>
          <p className="mt-2 max-w-sm text-sm text-dust">
            Create the first one and it appears on the home page and in the event directory straight away.
          </p>
          <Link href="/admin/events/new" className="mt-6 border border-paper/40 px-4 py-2 text-sm hover:border-paper">
            Create an event
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border border-line">
          <table className="w-full min-w-[860px] text-sm">
            <thead>
              <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                <th className="px-4 py-3 font-normal">Event</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal">Dates</th>
                <th className="px-4 py-3 font-normal">Rounds</th>
                <th className="px-4 py-3 font-normal">Ruleset</th>
                <th className="px-4 py-3 text-right font-normal">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((e) => {
                const done = e.rounds.filter((r) => r.status === 'completed').length
                return (
                  <tr key={e.id} className="border-b border-line-soft last:border-0 hover:bg-pit">
                    <td className="px-4 py-3">
                      <Link href={`/admin/events/${e.id}`} className="font-display text-xl font-extrabold uppercase leading-none hover:text-signal">
                        {e.name}
                      </Link>
                      <p className="mt-1 font-mono text-[11px] text-smoke">/events/{e.slug}</p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular text-dust">{fmtRange(e.start, e.end)}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular text-dust">
                      {done}/{e.rounds.length}
                    </td>
                    <td className="px-4 py-3 text-dust">{e.ruleset?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link
                          href={`/admin/events/${e.id}`}
                          className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper"
                        >
                          <Pencil className="size-3.5" /> Edit
                        </Link>
                        <Link
                          href={`/admin/events/${e.id}/results`}
                          className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-signal hover:text-signal"
                        >
                          <Trophy className="size-3.5" /> Results
                        </Link>
                        <Link
                          href={`/events/${e.slug}`}
                          className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper"
                        >
                          View <ArrowUpRight className="size-3.5" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
