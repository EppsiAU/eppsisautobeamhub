import Link from 'next/link'
import { inArray } from 'drizzle-orm'
import { ArrowUpRight, CalendarPlus, ClipboardList, Pencil, Trophy } from 'lucide-react'
import { db } from '../../../db'
import { users } from '../../../db/schema'
import { listEvents } from '@/lib/events'
import { pendingCounts } from '@/lib/entries'
import { canManageEvent } from '@/lib/account-rules'
import { fmtRange } from '@/lib/format'
import { StatusBadge } from '@/components/ui'
import { FormMessage } from '@/components/admin/fields'

import { requireStaff } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>
}) {
  const me = await requireStaff()
  const isAdmin = me.role === 'admin'
  const [{ saved, deleted }, all] = await Promise.all([searchParams, listEvents()])
  // Organisers only see (and manage) the events they created.
  const events = all.filter((e) => canManageEvent(me, e.ownerId))
  const savedEvent = saved ? events.find((e) => String(e.id) === saved) : undefined
  const sorted = [...events].sort((a, b) => b.start.localeCompare(a.start))
  const ownerIds = [...new Set(events.flatMap((e) => (e.ownerId === null ? [] : [e.ownerId])))]
  const [pending, owners] = await Promise.all([
    pendingCounts(events.map((e) => e.id)),
    isAdmin && ownerIds.length
      ? db.select({ id: users.id, displayName: users.displayName }).from(users).where(inArray(users.id, ownerIds))
      : [],
  ])
  const ownerName = new Map(owners.map((o) => [o.id, o.displayName]))

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
            Events <span className="text-dust">desk</span>
          </h1>
          <p className="mt-3 max-w-xl text-dust">
            {isAdmin
              ? 'Create events, edit their details and schedules, review entries, enter race results, or take events down.'
              : 'Create events and run the ones you created: details, schedule, entries and race results. Events created by other organisers don’t appear here.'}
          </p>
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
          <p className="font-display text-3xl font-extrabold uppercase">{isAdmin ? 'No events yet' : 'No events of yours yet'}</p>
          <p className="mt-2 max-w-sm text-sm text-dust">
            Create the first one and it appears on the home page and in the event directory straight away.
          </p>
          <Link href="/admin/events/new" className="mt-6 border border-paper/40 px-4 py-2 text-sm hover:border-paper">
            Create an event
          </Link>
        </div>
      ) : (
        <div className="mt-8 overflow-x-auto border border-line">
          <table className="w-full min-w-[980px] text-sm">
            <thead>
              <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                <th className="px-4 py-3 font-normal">Event</th>
                <th className="px-4 py-3 font-normal">Status</th>
                <th className="px-4 py-3 font-normal">Dates</th>
                <th className="px-4 py-3 font-normal">Rounds</th>
                <th className="px-4 py-3 font-normal">Entries</th>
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
                      <p className="mt-1 font-mono text-[11px] text-smoke">
                        /events/{e.slug}
                        {isAdmin && (
                          <span className="text-dust"> · by {e.ownerId !== null ? (ownerName.get(e.ownerId) ?? 'deleted account') : 'unknown'}</span>
                        )}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular text-dust">{fmtRange(e.start, e.end)}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular text-dust">
                      {done}/{e.rounds.length}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs tabular text-dust">
                      {e.registration.entries}/{e.registration.maxEntries}
                      {(pending.get(e.id) ?? 0) > 0 && (
                        <span className="ml-2 bg-amber/15 px-1.5 py-0.5 text-[10px] text-amber">{pending.get(e.id)} to review</span>
                      )}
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
                          href={`/admin/events/${e.id}/entries`}
                          className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-amber hover:text-amber"
                        >
                          <ClipboardList className="size-3.5" /> Entries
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
