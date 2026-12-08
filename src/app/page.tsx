import Link from 'next/link'
import { ArrowRight, Calculator, Gauge, MessageSquare, Ruler, ShieldCheck, Trophy } from 'lucide-react'
import { announcements, DISCORD_URL, driverStandings, getDriver, teamColor } from '@/lib/fixtures'
import { listEvents } from '@/lib/events'
import { daysUntil, fmtDate, fmtDay, fmtMonth, fmtGap, fmtRange, fmtWeekday } from '@/lib/format'
import { cdn } from '@/lib/img'
import { EventCard, Eyebrow, PosCell, SectionHeading, StatusBadge, TeamSwatch } from '@/components/ui'

// Events change whenever an admin edits them, so render per request.
export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const events = await listEvents()
  const live = events.filter((e) => e.status === 'live')
  const upcoming = events
    .filter((e) => e.status === 'registration' || e.status === 'upcoming')
    .sort((a, b) => a.start.localeCompare(b.start))
  const completed = events.filter((e) => e.status === 'completed').sort((a, b) => b.end.localeCompare(a.end))
  const featured = live[0]
  const nextRound = featured?.rounds.find((r) => r.status === 'next')
  const lastRound = featured ? [...featured.rounds].reverse().find((r) => r.results) : undefined
  const standings = featured ? driverStandings(featured).filter((r) => r.starts > 0).slice(0, 5) : []

  const tickerItems = [
    ...events.flatMap((e) =>
      e.rounds
        .filter((r) => r.results?.[0]?.status === 'finished')
        .map((r) => `${e.name} R${r.round} — ${getDriver(e, r.results![0].driverId).name} wins`),
    ),
    ...announcements.map((a) => a.title),
  ]
  if (!tickerItems.length) {
    tickerItems.push(
      ...upcoming.map((e) => `${e.name} · ${fmtRange(e.start, e.end)}`),
      'Build it in Automation',
      'Prove it in BeamNG.drive',
      "Eppsi's Autobeam Hub",
    )
  }

  return (
    <>
      {/* ── Hero ───────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <img
          src={cdn('/img/street-jump.jpg', 1800)}
          alt="A white number 01 muscle car airborne over a city street in BeamNG.drive"
          className="absolute inset-0 -z-10 h-full w-full object-cover object-[70%_center]"
          fetchPriority="high"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-ink via-ink/85 to-ink/10" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-transparent to-transparent" />

        <div className="mx-auto grid max-w-7xl gap-12 px-5 pb-16 pt-20 md:px-8 md:pb-24 md:pt-28 lg:grid-cols-[1.25fr_1fr]">
          <div>
            <Eyebrow className="rise">Eppsi&apos;s Autobeam Hub · Automation × BeamNG.drive</Eyebrow>
            <h1
              className="rise mt-6 font-display text-[clamp(3.5rem,9vw,7.5rem)] font-black uppercase leading-[0.86] tracking-tight"
              style={{ animationDelay: '80ms' }}
            >
              Build it in
              <br />
              Automation.
              <br />
              <span className="text-signal">Prove it</span> in Beam.
            </h1>
            <p className="rise mt-7 max-w-xl text-lg leading-relaxed text-dust" style={{ animationDelay: '160ms' }}>
              Every event, rulebook, result and announcement in one place. No more chasing spreadsheets
              and pinned Discord messages.
            </p>
            <div className="rise mt-9 flex flex-wrap gap-3" style={{ animationDelay: '240ms' }}>
              <Link
                href="/events"
                className="group flex items-center gap-2 bg-signal px-6 py-3.5 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
              >
                Browse events <ArrowRight className="size-5 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/tools"
                className="flex items-center gap-2 border border-paper/30 px-6 py-3.5 font-display text-lg font-extrabold uppercase tracking-wider transition-colors hover:border-paper hover:bg-paper/5"
              >
                Check your car
              </Link>
            </div>
          </div>

          {featured && nextRound && (
            <div className="rise self-end lg:justify-self-end" style={{ animationDelay: '320ms' }}>
              <div className="w-full max-w-md border border-line bg-ink/80 backdrop-blur-md">
                <div className="flex items-center justify-between border-b border-line px-5 py-3">
                  <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-dust">Next on track</span>
                  <StatusBadge status="live" />
                </div>
                <div className="grid grid-cols-[auto_1fr] gap-5 p-5">
                  <div className="flex flex-col items-center justify-center border border-signal/50 px-4 py-3">
                    <span className="font-display text-5xl font-black leading-none tabular">{Math.max(0, daysUntil(nextRound.date))}</span>
                    <span className="mt-1 font-mono text-[10px] uppercase tracking-widest text-signal">
                      {daysUntil(nextRound.date) === 1 ? 'day' : 'days'}
                    </span>
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">
                      {featured.name} · Round {nextRound.round}/{featured.rounds.length}
                    </p>
                    <p className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">{nextRound.name}</p>
                    <p className="mt-2 text-sm text-dust">
                      {[nextRound.venue, fmtWeekday(nextRound.date), nextRound.laps && `${nextRound.laps} laps`].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                </div>
                {lastRound?.results && lastRound.results.length > 1 && lastRound.results[1].status === 'finished' && (
                  <div className="border-t border-line-soft px-5 py-4 text-sm">
                    <span className="font-mono text-[11px] uppercase tracking-widest text-smoke">Last round · </span>
                    <span className="text-dust">
                      {getDriver(featured, lastRound.results[0].driverId).name} won {lastRound.name} by{' '}
                      <span className="font-mono text-paper">{fmtGap(lastRound.results[1], false)}</span>
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ── Ticker ─────────────────────────────────────────── */}
      <div className="overflow-hidden border-b border-line bg-pit py-3" aria-hidden="true">
        <div className="ticker flex w-max gap-10 whitespace-nowrap font-mono text-xs uppercase tracking-[0.18em] text-dust">
          {[...tickerItems, ...tickerItems].map((t, i) => (
            <span key={i} className="flex items-center gap-10">
              {t}
              <span className="size-1.5 rotate-45 bg-signal" />
            </span>
          ))}
        </div>
      </div>

      {/* ── In progress ────────────────────────────────────── */}
      {featured && (
        <section className="mx-auto max-w-7xl px-5 pt-20 md:px-8">
          <SectionHeading eyebrow="In progress" title="On track now" href={`/events/${featured.slug}`} linkLabel="Event page" />
          <div className="grid overflow-hidden border border-line lg:grid-cols-[1.1fr_1fr]">
            <div className="timing-grid relative border-b border-line p-6 md:p-8 lg:border-b-0 lg:border-r">
              <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">{featured.series}</p>
              <h3 className="mt-2 font-display text-5xl font-black uppercase leading-none md:text-6xl">{featured.name}</h3>
              <p className="mt-4 max-w-md text-dust">{featured.blurb}</p>

              <ol
                className="mt-8 grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${Math.min(Math.max(featured.rounds.length, 1), 12)}, minmax(0, 1fr))` }}
                aria-label="Season progress"
              >
                {featured.rounds.map((r) => (
                  <li key={r.round} className="group">
                    <div
                      className={
                        r.status === 'completed'
                          ? 'h-2 bg-paper'
                          : r.status === 'next'
                            ? 'h-2 bg-signal'
                            : 'h-2 bg-line'
                      }
                    />
                    <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-smoke">R{r.round}</p>
                    <p className="hidden truncate text-xs text-dust sm:block">{(r.venue || r.name).split(' — ')[0]}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-6 font-mono text-xs text-dust">
                {featured.rounds.filter((r) => r.status === 'completed').length} of {featured.rounds.length} rounds complete
                · {fmtRange(featured.start, featured.end)}
              </p>
            </div>

            <div className="bg-pit">
              <div className="flex items-center justify-between border-b border-line px-6 py-3.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-dust">Drivers&apos; standings</span>
                <Link href={`/results?event=${featured.slug}`} className="text-xs text-dust hover:text-signal">
                  Full table →
                </Link>
              </div>
              {standings.length === 0 && (
                <p className="px-6 py-10 text-sm text-dust">Standings appear here once the first results are published.</p>
              )}
              <ul>
                {standings.map((row, i) => {
                  const d = getDriver(featured, row.driverId)
                  const gap = i === 0 ? null : standings[0].points - row.points
                  return (
                    <li key={row.driverId} className="flex items-center gap-4 border-b border-line-soft px-6 py-3.5 last:border-0">
                      <PosCell pos={i + 1} />
                      {d.team && <TeamSwatch color={teamColor(d.team)} />}
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">{d.name}</p>
                        <p className="truncate text-xs text-smoke">{d.team || 'Privateer'}</p>
                      </div>
                      <span className="w-12 text-right font-mono text-xs text-smoke tabular">{gap ? `−${gap}` : ''}</span>
                      <span className="w-12 text-right font-display text-2xl font-extrabold tabular">{row.points}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* ── Upcoming ───────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pt-24 md:px-8">
        <SectionHeading eyebrow="Upcoming" title="Get on the grid" href="/events" linkLabel="All events" />
        {upcoming.length ? (
          <div className="grid gap-5 md:grid-cols-2">
            {upcoming.map((e, i) => (
              <EventCard key={e.slug} event={e} index={i} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing on the calendar yet" body="New events show up here as soon as they're announced. Check the Discord for what's coming next." />
        )}
      </section>

      {/* ── Recently completed ─────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-5 pt-24 md:px-8">
        <SectionHeading eyebrow="Recently completed" title="Chequered flag" href="/results" linkLabel="Results archive" />
        {completed.length === 0 && <Empty title="No finished events yet" body="Completed events and their podiums will be listed here." />}
        <div className={completed.length ? 'divide-y divide-line border-y border-line' : 'hidden'}>
          {completed.map((e) => {
            const podium = driverStandings(e).filter((row) => row.starts > 0).slice(0, 3)
            return (
              <Link
                key={e.slug}
                href={`/events/${e.slug}`}
                className="group grid items-center gap-6 py-7 transition-colors hover:bg-pit md:grid-cols-[110px_1.2fr_2fr] md:px-4"
              >
                <div className="flex items-baseline gap-2 md:block">
                  <span className="font-display text-5xl font-black leading-none tabular">{fmtDay(e.end)}</span>
                  <span className="font-mono text-xs uppercase tracking-widest text-smoke md:mt-1 md:block">
                    {fmtMonth(e.end)} {e.end.slice(0, 4)}
                  </span>
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">
                    {e.discipline} · {e.className}
                  </p>
                  <h3 className="mt-1 font-display text-3xl font-extrabold uppercase leading-none group-hover:text-signal">
                    {e.name}
                  </h3>
                  <p className="mt-2 text-sm text-dust">{e.blurb}</p>
                </div>
                <ol className="grid grid-cols-3 gap-2">
                  {podium.length === 0 && (
                    <li className="col-span-3 font-mono text-xs uppercase tracking-widest text-smoke">Results to be published</li>
                  )}
                  {podium.map((row, i) => {
                    const d = getDriver(e, row.driverId)
                    return (
                      <li
                        key={row.driverId}
                        className={`border border-line bg-ink px-3 ${i === 0 ? 'pb-6 pt-4' : i === 1 ? 'pb-4 pt-4' : 'pb-2 pt-4'}`}
                      >
                        <span className={`font-mono text-[10px] uppercase tracking-widest ${i === 0 ? 'text-signal' : 'text-smoke'}`}>
                          P{i + 1} · {row.points} pts
                        </span>
                        <p className="mt-1 truncate font-medium">{d.name}</p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-smoke">
                          {d.team && <TeamSwatch color={teamColor(d.team)} className="h-2.5" />}
                          {d.team || 'Privateer'}
                        </p>
                      </li>
                    )
                  })}
                </ol>
              </Link>
            )
          })}
        </div>
      </section>

      {/* ── Announcements + Discord ────────────────────────── */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 pt-24 md:px-8 lg:grid-cols-[1.6fr_1fr]">
        <div>
          <SectionHeading eyebrow="Race control" title="Announcements" />
          {announcements.length === 0 && (
            <Empty title="All quiet in race control" body="Official announcements, bulletins and results notices will appear here." />
          )}
          <ul className="space-y-px">
            {announcements.map((a) => {
              const ev = a.eventSlug ? events.find((e) => e.slug === a.eventSlug) : undefined
              return (
                <li key={a.id} className="grid gap-4 border-l-2 border-line bg-pit p-5 transition-colors hover:border-signal sm:grid-cols-[120px_1fr]">
                  <div className="font-mono text-xs text-smoke">
                    <p className="tabular">{fmtDate(a.date)}</p>
                    <p className="mt-1.5 inline-block border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-dust">
                      {a.tag}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-medium text-paper">{a.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-dust">{a.body}</p>
                    <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-smoke">
                      {a.author}
                      {ev && (
                        <>
                          {' · '}
                          <Link href={`/events/${ev.slug}`} className="text-dust underline-offset-4 hover:text-signal hover:underline">
                            {ev.name}
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <aside className="flex flex-col gap-5 lg:pt-[104px]">
          <a
            href={DISCORD_URL}
            target="_blank"
            rel="noreferrer"
            className="group relative overflow-hidden border border-line bg-garage p-7 transition-colors hover:border-signal"
          >
            <div className="kerb absolute inset-x-0 top-0 h-1.5 opacity-80" />
            <MessageSquare className="size-7 text-signal" />
            <h3 className="mt-5 font-display text-3xl font-extrabold uppercase leading-none">Join the paddock</h3>
            <p className="mt-3 text-sm leading-relaxed text-dust">
              Lobby passwords, live race chat and steward appeals happen on the Discord.
            </p>
            <span className="mt-6 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-paper">
              Open Discord <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </a>

          <div className="border border-line p-7">
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Builder&apos;s toolbox</p>
            <ul className="mt-5 space-y-4">
              {[
                { icon: Gauge, label: 'Maximum horsepower', hash: 'power' },
                { icon: Ruler, label: 'Maximum tyre width', hash: 'tyres' },
                { icon: Calculator, label: 'Power-to-weight', hash: 'ptw' },
                { icon: ShieldCheck, label: 'Vehicle eligibility check', hash: 'eligibility' },
              ].map(({ icon: Icon, label, hash }) => (
                <li key={hash}>
                  <Link href={`/tools#${hash}`} className="group flex items-center gap-3 text-dust hover:text-paper">
                    <Icon className="size-4 text-signal" />
                    <span className="flex-1">{label}</span>
                    <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <Link href="/results?view=drivers" className="group flex items-center gap-4 border border-line p-7 hover:border-dust/50">
            <Trophy className="size-7 text-amber" />
            <div className="flex-1">
              <p className="font-display text-2xl font-extrabold uppercase leading-none">All-time rankings</p>
              <p className="mt-1 text-sm text-dust">Every driver, every classified finish.</p>
            </div>
            <ArrowRight className="size-5 text-dust transition-transform group-hover:translate-x-1" />
          </Link>
        </aside>
      </section>
    </>
  )
}

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <div className="border border-dashed border-line px-6 py-14 text-center">
      <p className="font-display text-3xl font-extrabold uppercase">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-dust">{body}</p>
    </div>
  )
}
