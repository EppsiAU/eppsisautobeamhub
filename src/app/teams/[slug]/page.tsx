import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Crown, LogOut, Settings } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth'
import { canManageTeam, getTeamBySlug } from '@/lib/teams'
import { listEvents } from '@/lib/events'
import { teamColor, teamStandings, type EventStatus } from '@/lib/fixtures'
import { fmtDate, fmtRange } from '@/lib/format'
import { teamNameKey } from '@/lib/team-rules'
import { leaveTeam } from '@/app/actions/teams'
import { Eyebrow, Flag, StatusBadge } from '@/components/ui'
import { FormMessage } from '@/components/admin/fields'
import { ConfirmButton } from '@/components/ConfirmButton'
import { countryName } from '@/lib/countries'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const found = await getTeamBySlug(slug)
  return found ? { title: found.team.name, description: found.team.description.slice(0, 160) || undefined } : {}
}

export default async function TeamPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ created?: string; joined?: string; transferred?: string }>
}) {
  const [{ slug }, flags] = await Promise.all([params, searchParams])
  const [found, viewer, events] = await Promise.all([getTeamBySlug(slug), getCurrentUser(), listEvents()])
  if (!found) notFound()
  const { team, leader, members, entries } = found
  const isMember = !!viewer && members.some((m) => m.id === viewer.id)
  const manager = canManageTeam(viewer, team)
  const color = teamColor(team.name)

  // Results are matched by team name (case-insensitive), the same way team standings group them.
  const key = teamNameKey(team.name)
  const record = events
    .map((ev) => {
      const st = teamStandings(ev)
      const pos = st.findIndex((t) => teamNameKey(t.name) === key)
      return pos < 0 ? null : { ev, pos: pos + 1, row: st[pos] }
    })
    .filter((x) => x !== null)
    .sort((a, b) => b.ev.start.localeCompare(a.ev.start))
  const totals = record.reduce(
    (t, r) => ({ points: t.points + r.row.points, wins: t.wins + r.row.wins, podiums: t.podiums + r.row.podiums }),
    { points: 0, wins: 0, podiums: 0 },
  )

  return (
    <>
      <section className="timing-grid relative border-b border-line">
        <div className="absolute inset-x-0 top-0 h-1.5" style={{ background: color }} aria-hidden="true" />
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-10 md:px-8 md:pb-16">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link href="/teams" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
              <ArrowLeft className="size-4" /> All teams
            </Link>
            <div className="flex flex-wrap gap-2">
              {manager && (
                <Link
                  href={`/teams/${team.slug}/manage`}
                  className="inline-flex items-center gap-2 border border-signal px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-signal hover:bg-signal hover:text-ink"
                >
                  <Settings className="size-3.5" /> Manage team
                </Link>
              )}
              {isMember && team.leaderId !== viewer?.id && (
                <form action={leaveTeam}>
                  <input type="hidden" name="teamId" value={team.id} />
                  <ConfirmButton
                    message={`Leave ${team.name}? You’ll need a new invitation to rejoin.`}
                    className="inline-flex items-center gap-2 border border-line px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dust hover:border-red hover:text-red"
                  >
                    <LogOut className="size-3.5" /> Leave team
                  </ConfirmButton>
                </form>
              )}
            </div>
          </div>
          <div className="mt-6 max-w-xl space-y-2">
            {flags.created && <FormMessage ok="Team created. Invite your drivers from Manage team." />}
            {flags.joined && <FormMessage ok={`Welcome to ${team.name}.`} />}
            {flags.transferred && <FormMessage ok="Team leadership handed over." />}
          </div>
          <Eyebrow className="mt-10">Team{team.nationality ? ` · ${countryName(team.nationality)}` : ''}</Eyebrow>
          <h1 className="rise mt-4 flex flex-wrap items-center gap-4 font-display text-[clamp(3.25rem,9vw,7rem)] font-black uppercase leading-[0.86]">
            <Flag code={team.nationality} className="text-[0.45em]" />
            {team.name}
          </h1>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-dust">
            {leader && (
              <span className="flex items-center gap-2">
                <Crown className="size-4 text-amber" /> Led by {leader.displayName}
              </span>
            )}
            <span>
              {members.length} driver{members.length === 1 ? '' : 's'}
            </span>
            <span className="font-mono text-xs uppercase tracking-widest text-smoke">
              Founded {fmtDate(team.createdAt.toISOString().slice(0, 10))}
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 md:px-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-16">
          {team.description && (
            <section>
              <Eyebrow>About</Eyebrow>
              <div className="mt-5 space-y-4 text-lg leading-relaxed text-dust">
                {team.description.split(/\n\s*\n/).map((p, i) => (
                  <p key={i} className={i === 0 ? 'whitespace-pre-line text-paper' : 'whitespace-pre-line'}>
                    {p}
                  </p>
                ))}
              </div>
            </section>
          )}

          <section>
            <Eyebrow>Drivers</Eyebrow>
            <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 bg-ink px-4 py-3.5">
                  <Flag code={m.nationality} className="text-[13px]" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{m.displayName}</p>
                    <p className="font-mono text-[11px] text-smoke">@{m.username}</p>
                  </div>
                  {m.id === team.leaderId && (
                    <span className="inline-flex items-center gap-1 border border-amber/50 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-amber">
                      <Crown className="size-3" /> Leader
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <Eyebrow>Results</Eyebrow>
            {record.length === 0 ? (
              <p className="mt-5 border border-dashed border-line p-8 text-center text-dust">
                No published results under this name yet.
              </p>
            ) : (
              <div className="mt-6 overflow-x-auto border border-line">
                <table className="w-full min-w-[520px] text-sm">
                  <thead>
                    <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                      <th className="px-4 py-3 font-normal">Event</th>
                      <th className="px-4 py-3 font-normal">Team pos</th>
                      <th className="px-4 py-3 text-right font-normal">Pts</th>
                      <th className="px-4 py-3 text-right font-normal">Wins</th>
                      <th className="px-4 py-3 text-right font-normal">Podiums</th>
                    </tr>
                  </thead>
                  <tbody>
                    {record.map(({ ev, pos, row }) => (
                      <tr key={ev.id} className="border-b border-line-soft last:border-0">
                        <td className="px-4 py-2.5">
                          <Link href={`/results?event=${ev.slug}`} className="font-medium hover:text-signal">
                            {ev.name}
                          </Link>
                        </td>
                        <td className="px-4 py-2.5 font-mono tabular">P{pos}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular">{row.points}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular">{row.wins}</td>
                        <td className="px-4 py-2.5 text-right font-mono tabular">{row.podiums}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <dl className="grid grid-cols-3 border-l border-t border-line">
            {[
              ['Points', totals.points],
              ['Wins', totals.wins],
              ['Podiums', totals.podiums],
            ].map(([k, v]) => (
              <div key={k} className="border-b border-r border-line p-4">
                <dt className="font-mono text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
                <dd className="mt-1.5 font-display text-3xl font-black leading-none tabular">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="border border-line">
            <p className="border-b border-line px-6 py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">
              Entries · {entries.length}
            </p>
            {entries.length === 0 ? (
              <p className="px-6 py-5 text-sm text-dust">No event entries under this team yet.</p>
            ) : (
              <ul>
                {entries.map((x) => (
                  <li key={`${x.eventId}-${x.driver}`} className="border-b border-line-soft px-6 py-4 last:border-0">
                    <div className="flex items-center justify-between gap-3">
                      <Link href={`/events/${x.slug}`} className="font-medium leading-snug hover:text-signal">
                        {x.name}
                      </Link>
                      <StatusBadge status={x.status as EventStatus} />
                    </div>
                    <p className="mt-1 text-xs text-dust">
                      {x.driver} · {x.car}
                      {x.entryStatus === 'pending' && <span className="text-amber"> · awaiting approval</span>}
                    </p>
                    <p className="mt-0.5 font-mono text-[11px] text-smoke tabular">{fmtRange(x.startDate, x.endDate)}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </>
  )
}
