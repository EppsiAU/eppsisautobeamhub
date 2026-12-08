'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import clsx from 'clsx'
import { ArrowUpRight, Search, SearchX } from 'lucide-react'
import { DISCIPLINES, getRuleset, type CompEvent, type Discipline, type EventStatus } from '@/lib/fixtures'
import { fmtDay, fmtMonth, fmtRange, STATUS_LABEL } from '@/lib/format'
import { StatusBadge } from './ui'

const STATUSES: (EventStatus | 'all')[] = ['all', 'registration', 'live', 'upcoming', 'completed']
const ORDER: Record<EventStatus, number> = { live: 0, registration: 1, upcoming: 2, completed: 3 }

export function EventDirectory({ events, initialStatus }: { events: CompEvent[]; initialStatus?: string }) {
  const [status, setStatus] = useState<EventStatus | 'all'>(
    STATUSES.includes(initialStatus as EventStatus) ? (initialStatus as EventStatus) : 'all',
  )
  const [disc, setDisc] = useState<Discipline | null>(null)
  const [q, setQ] = useState('')

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return events
      .filter((e) => status === 'all' || e.status === status)
      .filter((e) => !disc || e.discipline === disc)
      .filter(
        (e) =>
          !needle ||
          [e.name, e.series, e.className, e.venueSummary, e.discipline].some((s) => s.toLowerCase().includes(needle)),
      )
      .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.start.localeCompare(b.start))
  }, [events, status, disc, q])

  const reset = () => {
    setStatus('all')
    setDisc(null)
    setQ('')
  }

  return (
    <div className="pt-8">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Filter by status">
          {STATUSES.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={clsx(
                'border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors',
                status === s ? 'border-paper bg-paper text-ink' : 'border-line text-dust hover:border-dust hover:text-paper',
              )}
            >
              {s === 'all' ? 'All' : STATUS_LABEL[s]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1">
            {DISCIPLINES.map((d) => (
              <button
                key={d}
                aria-pressed={disc === d}
                onClick={() => setDisc(disc === d ? null : d)}
                className={clsx(
                  'px-3 py-2 text-sm transition-colors',
                  disc === d ? 'text-signal underline decoration-2 underline-offset-8' : 'text-dust hover:text-paper',
                )}
              >
                {d}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 border border-line bg-pit px-3 py-2 focus-within:border-signal">
            <Search className="size-4 text-smoke" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search events, venues…"
              className="w-48 bg-transparent text-sm outline-none placeholder:text-smoke"
              aria-label="Search events"
            />
          </label>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="mt-10 flex flex-col items-center border border-dashed border-line px-6 py-20 text-center">
          <SearchX className="size-8 text-smoke" />
          <p className="mt-4 font-display text-3xl font-extrabold uppercase">
            {events.length ? 'No events match' : 'No events yet'}
          </p>
          <p className="mt-2 max-w-sm text-sm text-dust">
            {events.length
              ? 'Try another discipline or clear your search to see the full calendar.'
              : 'The calendar is empty for now. New events appear here as soon as they’re announced.'}
          </p>
          {events.length > 0 && (
            <button onClick={reset} className="mt-6 border border-paper/40 px-4 py-2 text-sm hover:border-paper">
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <ul className="mt-8 border-t border-line">
          {list.map((e, i) => {
            const rs = getRuleset(e.rulesetId)
            const pct = Math.min(100, Math.round((e.registration.entries / Math.max(1, e.registration.maxEntries)) * 100))
            return (
              <li key={e.slug} className="rise" style={{ animationDelay: `${i * 50}ms` }}>
                <Link
                  href={`/events/${e.slug}`}
                  className={clsx(
                    'group grid grid-cols-[72px_1fr] gap-x-5 gap-y-4 border-b border-line py-6 transition-colors hover:bg-pit md:grid-cols-[96px_1.6fr_1fr_160px_32px] md:items-center md:px-4',
                    e.status === 'completed' && 'opacity-75 hover:opacity-100',
                  )}
                >
                  <div className="row-span-2 border-l-2 border-signal pl-3 md:row-span-1">
                    <p className="font-display text-4xl font-black leading-none tabular">{fmtDay(e.start)}</p>
                    <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-smoke">
                      {fmtMonth(e.start)} {e.start.slice(2, 4)}
                    </p>
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={e.status} />
                      <span className="font-mono text-[11px] uppercase tracking-widest text-smoke">
                        {e.discipline} · {e.className}
                      </span>
                    </div>
                    <h2 className="mt-2 font-display text-3xl font-extrabold uppercase leading-none group-hover:text-signal md:text-4xl">
                      {e.name}
                    </h2>
                    <p className="mt-1.5 text-sm text-dust">{e.venueSummary}</p>
                  </div>
                  <div className="text-sm text-dust">
                    <p className="font-mono text-xs tabular text-paper">{fmtRange(e.start, e.end)}</p>
                    <p className="mt-1">
                      {rs?.name} <span className="text-smoke">{rs?.version}</span>
                    </p>
                  </div>
                  <div className="col-start-2 md:col-start-auto">
                    <div className="flex justify-between font-mono text-[11px] text-smoke">
                      <span>Entries</span>
                      <span className="tabular text-dust">
                        {e.registration.entries}/{e.registration.maxEntries}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 bg-line">
                      <div className={clsx('h-full', e.status === 'registration' ? 'bg-amber' : 'bg-dust/60')} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <ArrowUpRight className="hidden size-5 text-smoke transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-signal md:block" />
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
