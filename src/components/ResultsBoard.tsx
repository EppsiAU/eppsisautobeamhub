'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import clsx from 'clsx'
import {
  careerRankings,
  driverAcross,
  driverStandings,
  eventsWithResults,
  getDriver,
  teamColor,
  type CompEvent,
  teamCareerRankings,
  teamStandings,
} from '@/lib/fixtures'
import { fmtGap, fmtRaceTime, fmtWeekday } from '@/lib/format'
import { Flag, PosCell, StatusBadge, TeamSwatch } from './ui'

type View = 'event' | 'drivers' | 'teams'
type EventTab = 'drivers' | 'teams' | 'race'

const th = 'px-4 py-3 font-normal'

export function ResultsBoard({
  events,
  initialEvent,
  initialView,
}: {
  events: CompEvent[]
  initialEvent?: string
  initialView?: string
}) {
  // Only called with at least one event that has results (the page shows an empty state otherwise).
  const list = eventsWithResults(events)
  const getEvent = (s: string) => list.find((e) => e.slug === s)
  const [view, setView] = useState<View>(initialView === 'drivers' || initialView === 'teams' ? initialView : 'event')
  const [slug, setSlug] = useState(getEvent(initialEvent ?? '') && list.some((e) => e.slug === initialEvent) ? initialEvent! : list[0].slug)
  const [tab, setTab] = useState<EventTab>('drivers')
  const event = getEvent(slug)!
  const raced = event.rounds.filter((r) => r.results)
  const [roundNo, setRoundNo] = useState(raced[raced.length - 1].round)
  const round = event.rounds.find((r) => r.round === roundNo && r.results) ?? raced[raced.length - 1]

  const standings = useMemo(() => driverStandings(event).filter((r) => r.starts > 0), [event])
  const tStandings = useMemo(() => teamStandings(event), [event])
  const career = useMemo(() => careerRankings(events), [events])
  const teamCareer = useMemo(() => teamCareerRankings(events), [events])

  const pickEvent = (s: string) => {
    setSlug(s)
    const ev = getEvent(s)!
    const r = ev.rounds.filter((x) => x.results)
    setRoundNo(r[r.length - 1].round)
  }

  return (
    <div className="mt-10">
      {/* Top-level view switch */}
      <div className="flex flex-wrap border-b border-line" role="tablist">
        {(
          [
            ['event', 'By event'],
            ['drivers', 'Driver rankings'],
            ['teams', 'Team rankings'],
          ] as [View, string][]
        ).map(([v, label]) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={clsx(
              '-mb-px border-b-[3px] px-5 py-3 font-display text-xl font-extrabold uppercase tracking-wide transition-colors',
              view === v ? 'border-signal text-paper' : 'border-transparent text-smoke hover:text-dust',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {view === 'event' && (
        <div className="mt-8">
          {/* Event picker */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {list.map((e) => (
              <button
                key={e.slug}
                onClick={() => pickEvent(e.slug)}
                className={clsx(
                  'shrink-0 border px-4 py-3 text-left transition-colors',
                  e.slug === slug ? 'border-paper bg-garage' : 'border-line hover:border-dust/60',
                )}
              >
                <span className="block font-mono text-[10px] uppercase tracking-widest text-smoke">
                  {e.series} · {e.className}
                </span>
                <span className="mt-0.5 block font-display text-xl font-extrabold uppercase leading-tight">{e.name}</span>
              </button>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <StatusBadge status={event.status} />
              <Link href={`/events/${event.slug}`} className="text-sm text-dust hover:text-signal">
                Event page →
              </Link>
            </div>
            <div className="flex gap-1">
              {(
                [
                  ['drivers', 'Drivers'],
                  ['teams', 'Teams'],
                  ['race', 'Race results'],
                ] as [EventTab, string][]
              ).map(([t, label]) => (
                <button
                  key={t}
                  onClick={() => setTab(t)}
                  aria-pressed={tab === t}
                  className={clsx(
                    'border px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.14em]',
                    tab === t ? 'border-paper bg-paper text-ink' : 'border-line text-dust hover:text-paper',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {tab === 'drivers' && (
            <div className="mt-5 overflow-x-auto border border-line">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                    <th className={th}>Pos</th>
                    <th className={th}>Driver</th>
                    {event.rounds.length > 1 &&
                      event.rounds.map((r) => (
                        <th key={r.round} className={clsx(th, 'text-center')} title={r.name}>
                          R{r.round}
                        </th>
                      ))}
                    <th className={clsx(th, 'text-center')}>Wins</th>
                    <th className={clsx(th, 'text-right')}>Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.map((row, i) => {
                    const d = getDriver(event, row.driverId)
                    return (
                      <tr key={row.driverId} className="border-b border-line-soft last:border-0 hover:bg-pit">
                        <td className="px-4 py-2.5">
                          <PosCell pos={i + 1} />
                        </td>
                        <td className="px-4 py-2.5">
                          <span className="flex items-center gap-2.5">
                            {d.team && <TeamSwatch color={teamColor(d.team)} />}
                            <Flag code={d.country} className="text-[13px]" />
                            <span className="font-medium">{d.name}</span>
                            <span className="truncate text-xs text-smoke">{d.team || 'Privateer'}</span>
                          </span>
                        </td>
                        {event.rounds.length > 1 &&
                          row.perRound.map((p, ri) => (
                            <td key={ri} className="px-2 py-2.5 text-center font-mono text-xs tabular">
                              {p === null ? (
                                <span className="text-line">·</span>
                              ) : p < 0 ? (
                                <span className="text-red">{p === -2 ? 'DSQ' : 'DNF'}</span>
                              ) : (
                                <span className={p >= event.pointsSystem[0] ? 'text-signal' : 'text-dust'}>{p}</span>
                              )}
                            </td>
                          ))}
                        <td className="px-4 py-2.5 text-center font-mono text-xs text-dust tabular">{row.wins || '—'}</td>
                        <td className="px-4 py-2.5 text-right font-display text-xl font-extrabold tabular">{row.points}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'teams' && tStandings.length === 0 && (
            <p className="mt-5 border border-dashed border-line p-10 text-center text-sm text-dust">
              No team standings — none of this event’s results list a team.
            </p>
          )}

          {tab === 'teams' && (
            <ol className="mt-5 grid gap-3">
              {tStandings.map((row, i) => {
                const t = row
                const max = tStandings[0].points || 1
                return (
                  <li key={row.teamId} className="grid grid-cols-[auto_1fr_auto] items-center gap-5 border border-line p-4 md:px-6">
                    <PosCell pos={i + 1} />
                    <div className="min-w-0">
                      <p className="flex items-center gap-2.5 font-display text-2xl font-extrabold uppercase leading-none">
                        <TeamSwatch color={t.color} className="h-5" />
                        {t.name}
                      </p>
                      <div className="mt-3 h-1.5 bg-line">
                        <div className="h-full" style={{ width: `${(row.points / max) * 100}%`, background: t.color }} />
                      </div>
                      <p className="mt-2 truncate text-xs text-smoke">
                        {row.drivers.map((id, j) => {
                          const d = getDriver(event, id)
                          return (
                            <span key={id}>
                              {j > 0 && ' · '}
                              <Flag code={d?.country} className="mr-1 align-[-1px]" />
                              {d?.name}
                            </span>
                          )
                        })}
                      </p>
                    </div>
                    <span className="font-display text-3xl font-black tabular">{row.points}</span>
                  </li>
                )
              })}
            </ol>
          )}

          {tab === 'race' && (
            <div className="mt-5">
              {raced.length > 1 && (
                <div className="mb-4 flex flex-wrap gap-1">
                  {raced.map((r) => (
                    <button
                      key={r.round}
                      onClick={() => setRoundNo(r.round)}
                      className={clsx(
                        'border px-3 py-1.5 font-mono text-xs',
                        r.round === round.round ? 'border-signal text-signal' : 'border-line text-dust hover:text-paper',
                      )}
                    >
                      R{r.round} · {r.name}
                    </button>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap items-baseline justify-between gap-2 border border-b-0 border-line bg-pit px-4 py-3">
                <p className="font-display text-2xl font-extrabold uppercase">{round.name}</p>
                <p className="font-mono text-xs text-dust">
                  {[round.venue, fmtWeekday(round.date), round.laps && `${round.laps} laps`].filter(Boolean).join(' · ')}
                </p>
              </div>
              <div className="overflow-x-auto border border-line">
                <table className="w-full min-w-[620px] text-sm">
                  <thead>
                    <tr className="border-b border-line text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                      <th className={th}>Pos</th>
                      <th className={th}>Driver</th>
                      <th className={th}>Car</th>
                      <th className={clsx(th, 'text-right')}>Time / Gap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {round.results!.map((res, i) => {
                      const d = getDriver(event, res.driverId)
                      return (
                        <tr key={res.driverId} className="border-b border-line-soft last:border-0 hover:bg-pit">
                          <td className="px-4 py-2.5">
                            {res.status !== 'finished' ? (
                              <span className="font-mono text-xs text-red">{res.status.toUpperCase()}</span>
                            ) : (
                              <PosCell pos={i + 1} />
                            )}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="flex items-center gap-2.5">
                              {res.team && <TeamSwatch color={teamColor(res.team)} />}
                              <Flag code={d.country} className="text-[13px]" />
                              <span className="font-medium">{d.name}</span>
                              {res.team && <span className="text-xs text-smoke">{res.team}</span>}
                              {round.fastestLap?.driverId === res.driverId && (
                                <span className="bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] text-amber" title="Fastest lap">
                                  FL {fmtRaceTime(round.fastestLap.timeMs)}
                                </span>
                              )}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-dust">{res.car || '—'}</td>
                          <td className="px-4 py-2.5 text-right font-mono tabular">{fmtGap(res, i === 0)}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {view === 'drivers' && (
        <div className="mt-8">
          <p className="mb-5 text-sm text-dust">All classified results across every event on record.</p>
          <div className="overflow-x-auto border border-line">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                  <th className={th}>Rank</th>
                  <th className={th}>Driver</th>
                  <th className={clsx(th, 'text-center')}>Events</th>
                  <th className={clsx(th, 'text-center')}>Starts</th>
                  <th className={clsx(th, 'text-center')}>Wins</th>
                  <th className={clsx(th, 'text-center')}>Podiums</th>
                  <th className={clsx(th, 'text-right')}>Points</th>
                </tr>
              </thead>
              <tbody>
                {career.map((row, i) => {
                  const d = driverAcross(list, row.driverId)
                  return (
                    <tr key={row.driverId} className="border-b border-line-soft last:border-0 hover:bg-pit">
                      <td className="px-4 py-2.5">
                        <PosCell pos={i + 1} />
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="flex items-center gap-2.5">
                          {d.team && <TeamSwatch color={teamColor(d.team)} />}
                          <Flag code={d.country} className="text-[13px]" />
                          <span className="font-medium">{d.name}</span>
                          {d.handle && <span className="font-mono text-[11px] text-smoke">@{d.handle}</span>}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs text-dust tabular">{row.events}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs text-dust tabular">{row.starts}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs tabular">{row.wins || '—'}</td>
                      <td className="px-4 py-2.5 text-center font-mono text-xs tabular">{row.podiums || '—'}</td>
                      <td className="px-4 py-2.5 text-right font-display text-xl font-extrabold tabular">{row.points}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {view === 'teams' && teamCareer.length === 0 && (
        <p className="mt-8 border border-dashed border-line p-10 text-center text-sm text-dust">
          No team rankings yet — they appear once results list the drivers’ teams.
        </p>
      )}

      {view === 'teams' && (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {teamCareer.map((row, i) => {
            const t = row
            return (
              <div key={row.teamId} className="relative overflow-hidden border border-line p-6">
                <span className="absolute inset-y-0 left-0 w-1" style={{ background: t.color }} />
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">
                      #{i + 1} · {t.events} event{t.events === 1 ? '' : 's'}
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">{t.name}</p>
                  </div>
                  <span className="font-display text-4xl font-black tabular">{row.points}</span>
                </div>
                <dl className="mt-5 grid grid-cols-3 border-t border-line-soft pt-4 font-mono text-xs">
                  {[
                    ['Titles', row.titles],
                    ['Wins', row.wins],
                    ['Podiums', row.podiums],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
                      <dd className="mt-1 text-lg text-paper tabular">{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
