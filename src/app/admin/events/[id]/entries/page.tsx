import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight, Check, Pencil, RotateCcw, Trash2, Trophy, X } from 'lucide-react'
import clsx from 'clsx'
import { requireEventManager } from '@/lib/auth'
import { getEventForEdit } from '@/lib/events'
import { entriesForEvent } from '@/lib/entries'
import { REVIEW_NOTE_MAX, registrationState, type EntryStatus } from '@/lib/entry-rules'
import type { EventStatus } from '@/lib/fixtures'
import { fmtDate, today } from '@/lib/format'
import { reviewEntry, removeEntry } from '@/app/actions/entries'
import { Flag, TeamSwatch } from '@/components/ui'
import { EntryStatusBadge } from '@/components/EntryStatusBadge'
import { ConfirmButton } from '@/components/ConfirmButton'
import { teamColor } from '@/lib/fixtures'

export const metadata: Metadata = { title: 'Entries · Race control' }
export const dynamic = 'force-dynamic'

const STATE_LABEL = {
  open: 'Registration is open',
  full: 'Registration is open but the grid is full',
  'not-yet': 'Registration hasn’t opened yet',
  closed: 'Registration is closed',
} as const

const ORDER: Record<EntryStatus, number> = { pending: 0, approved: 1, rejected: 2 }

export default async function EventEntriesPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const num = Number(id)
  await requireEventManager(num, `/admin/events/${id}/entries`)
  const [found, entries] = await Promise.all([getEventForEdit(num), entriesForEvent(num)])
  if (!found) notFound()
  const e = found.event
  const taken = entries.filter((x) => x.status !== 'rejected').length
  const approved = entries.filter((x) => x.status === 'approved').length
  const pending = entries.filter((x) => x.status === 'pending').length
  const state = registrationState({ ...e, status: e.status as EventStatus }, taken, today())
  const sorted = [...entries].sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.createdAt.getTime() - b.createdAt.getTime())

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All events
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <Link href={`/admin/events/${e.id}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-paper">
            <Pencil className="size-4" /> Edit event
          </Link>
          <Link href={`/admin/events/${e.id}/results`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-paper">
            <Trophy className="size-4" /> Results
          </Link>
          <Link href={`/events/${e.slug}`} className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
            Public page <ArrowUpRight className="size-4" />
          </Link>
        </div>
      </div>
      <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.22em] text-amber">Entries</p>
      <h1 className="mt-2 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">{e.name}</h1>

      <dl className="mt-8 grid grid-cols-2 border-l border-t border-line sm:grid-cols-4">
        {[
          ['Places taken', `${taken} / ${e.maxEntries}`],
          ['Approved', String(approved)],
          ['To review', String(pending)],
          ['Window', `${fmtDate(e.regOpens)} – ${fmtDate(e.regCloses)}`],
        ].map(([k, v]) => (
          <div key={k} className="border-b border-r border-line p-4">
            <dt className="font-mono text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
            <dd className="mt-1.5 font-display text-2xl font-extrabold uppercase leading-none tabular">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 max-w-3xl text-sm text-dust">
        {STATE_LABEL[state]}.{' '}
        {e.status !== 'registration' && state !== 'closed'
          ? 'Set the event’s status to “Registration open” to start taking entries. '
          : ''}
        Pending and approved entries take up a place; only approved entries appear on the public entry list. Rejecting an
        entry frees its place, and your note is shown to the driver.
      </p>

      {sorted.length === 0 ? (
        <div className="mt-8 border border-dashed border-line px-6 py-16 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No entries yet</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-dust">
            Drivers register from the event page while registration is open. Their entries land here for review.
          </p>
        </div>
      ) : (
        <ul className="mt-8 border-t border-line">
          {sorted.map((x) => (
            <li
              key={x.id}
              className={clsx(
                'grid gap-4 border-b border-line py-5 lg:grid-cols-[1fr_minmax(0,420px)]',
                x.status === 'rejected' && 'opacity-60',
              )}
            >
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <Flag code={x.nationality} className="text-[13px]" />
                  <span className="font-display text-2xl font-extrabold uppercase leading-none">{x.displayName}</span>
                  <span className="font-mono text-xs text-smoke">@{x.username}</span>
                  <EntryStatusBadge status={x.status} />
                </p>
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-dust">
                  <span className="flex items-center gap-1.5">
                    {x.team && <TeamSwatch color={teamColor(x.team)} className="h-3" />}
                    {x.team || 'Privateer'}
                  </span>
                  <span>{x.car}</span>
                  <span className="font-mono text-[11px] text-smoke">Entered {fmtDate(x.createdAt.toISOString().slice(0, 10))}</span>
                </p>
                {x.notes && <p className="mt-2 max-w-2xl whitespace-pre-line border-l-2 border-line pl-3 text-sm text-dust">{x.notes}</p>}
                {x.reviewNote && (
                  <p className="mt-2 text-sm text-smoke">
                    Note to driver: <span className="text-dust">{x.reviewNote}</span>
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 lg:items-end">
                <form action={reviewEntry} className="flex w-full flex-wrap gap-2 lg:justify-end">
                  <input type="hidden" name="entryId" value={x.id} />
                  {x.status !== 'approved' && (
                    <input
                      name="note"
                      maxLength={REVIEW_NOTE_MAX}
                      defaultValue={x.reviewNote}
                      placeholder="Note to the driver (optional)"
                      aria-label={`Note to ${x.displayName}`}
                      className="min-w-0 flex-1 border border-line bg-ink px-3 py-1.5 text-sm text-paper outline-none placeholder:text-smoke focus:border-signal"
                    />
                  )}
                  {x.status !== 'approved' && (
                    <button
                      name="status"
                      value="approved"
                      className="flex items-center gap-1.5 border border-green/60 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-green hover:bg-green hover:text-ink"
                    >
                      <Check className="size-3.5" /> Approve
                    </button>
                  )}
                  {x.status !== 'rejected' && (
                    <button
                      name="status"
                      value="rejected"
                      className="flex items-center gap-1.5 border border-red/50 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-red hover:bg-red hover:text-ink"
                    >
                      <X className="size-3.5" /> Reject
                    </button>
                  )}
                  {x.status !== 'pending' && (
                    <button
                      name="status"
                      value="pending"
                      className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper"
                    >
                      <RotateCcw className="size-3.5" /> Back to pending
                    </button>
                  )}
                </form>
                <form action={removeEntry}>
                  <input type="hidden" name="entryId" value={x.id} />
                  <ConfirmButton
                    message={`Remove ${x.displayName}’s entry? They’ll be able to register again while registration is open.`}
                    className="flex items-center gap-1.5 px-1 py-1 font-mono text-[10px] uppercase tracking-widest text-smoke hover:text-red"
                  >
                    <Trash2 className="size-3.5" /> Remove entry
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
