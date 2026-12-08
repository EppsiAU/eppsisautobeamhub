import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowRight, Calendar, ClipboardList, Download, FileText, Flag, MapPin, Pencil, Trophy, Users } from 'lucide-react'
import clsx from 'clsx'
import { ALL_ASPIRATIONS, ALL_DRIVETRAINS, ALL_FUELS, carFor, driverStandings, getDriver, teamColor, type Ruleset } from '@/lib/fixtures'
import {
  ALL_TYRE_COMPOUNDS,
  allowedLabel,
  BODY_TYPES,
  BRAKE_TYPES,
  CHASSIS_DESIGNS,
  CHASSIS_MATERIALS,
  compoundsByType,
  DIFFERENTIALS,
  ENGINE_PLACEMENTS,
  GEARBOXES,
  isAwd,
  PANEL_MATERIALS,
  RIM_MATERIALS,
  SUSPENSIONS,
} from '@/lib/tech'
import { getEventBySlug } from '@/lib/events'
import { getRulesetById } from '@/lib/rulesets'
import { getCurrentUser } from '@/lib/auth'
import { canManageEvent } from '@/lib/account-rules'
import { entryFor } from '@/lib/entries'
import { getMembership } from '@/lib/teams'
import { canEditEntry, registrationState } from '@/lib/entry-rules'
import { daysUntil, fmtDate, fmtGap, fmtRaceTime, fmtRange, fmtWeekday, today } from '@/lib/format'
import { cdn } from '@/lib/img'
import { Eyebrow, Flag as NationFlag, PosCell, StatusBadge, TeamSwatch } from '@/components/ui'
import { EntryPanel } from '@/components/EntryPanel'
import { AnnouncementList } from '@/components/AnnouncementList'
import { announcementsForEvent } from '@/lib/announcements'
import { filesForEntries } from '@/lib/vehicle-files'
import { uploadsOpen } from '@/lib/vehicle-file-rules'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const e = await getEventBySlug(slug)
  return e ? { title: e.name, description: e.blurb } : {}
}

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const event = await getEventBySlug(slug)
  if (!event) notFound()
  const [rs, viewer, notices] = await Promise.all([
    getRulesetById(event.rulesetId),
    getCurrentUser(),
    announcementsForEvent(event.id),
  ])
  const [myEntry, myTeam] = viewer ? await Promise.all([entryFor(event.id, viewer.id), getMembership(viewer.id)]) : [null, null]
  const manager = canManageEvent(viewer, event.ownerId)
  const myFiles = myEntry ? ((await filesForEntries([myEntry.id])).get(myEntry.id) ?? []) : []
  const latest = [...event.rounds].reverse().find((r) => r.results)
  const standings = driverStandings(event)
  // The entry list is every approved entry, then anyone classified in a published result who didn't register online.
  const classified = standings.filter((s) => s.starts > 0).map((s) => s.driverId)
  const grid = [...event.entrants, ...classified.filter((id) => !event.entrants.includes(id))]
  const reg = event.registration
  const regState = registrationState(
    { status: event.status, regOpens: reg.opens, regCloses: reg.closes, maxEntries: reg.maxEntries },
    reg.entries,
    today(),
  )
  const pct = Math.min(100, Math.round((reg.entries / Math.max(1, reg.maxEntries)) * 100))

  return (
    <>
      {/* Header */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <img src={cdn(event.image, 1800)} alt="" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/80 to-ink/30" />
        <div className="mx-auto max-w-7xl px-5 pb-12 pt-10 md:px-8 md:pb-16">
          <Link href="/events" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
            <ArrowLeft className="size-4" /> Event directory
          </Link>
          {manager && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/admin/events/${event.id}/entries`}
                className="inline-flex items-center gap-2 border border-amber/60 bg-ink/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-amber hover:bg-amber hover:text-ink"
              >
                <ClipboardList className="size-3.5" /> Review entries
              </Link>
              <Link
                href={`/admin/events/${event.id}/results`}
                className="inline-flex items-center gap-2 border border-signal bg-ink/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-signal hover:bg-signal hover:text-ink"
              >
                <Trophy className="size-3.5" /> Enter results
              </Link>
              <Link
                href={`/admin/events/${event.id}`}
                className="inline-flex items-center gap-2 border border-line bg-ink/70 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-dust hover:border-dust hover:text-paper"
              >
                <Pencil className="size-3.5" /> Edit event
              </Link>
            </div>
          )}
          <div className="mt-16 flex flex-wrap items-center gap-3 md:mt-24">
            <StatusBadge status={event.status} />
            <span className="font-mono text-[11px] uppercase tracking-widest text-dust">
              {event.series} · {event.discipline} · {event.className}
            </span>
          </div>
          <h1 className="rise mt-4 font-display text-[clamp(3.25rem,9vw,7rem)] font-black uppercase leading-[0.86]">
            {event.name}
          </h1>
          <div className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-dust">
            <span className="flex items-center gap-2">
              <Calendar className="size-4 text-signal" /> {fmtRange(event.start, event.end)}
            </span>
            {event.venueSummary && (
              <span className="flex items-center gap-2">
                <MapPin className="size-4 text-signal" /> {event.venueSummary}
              </span>
            )}
            <span className="flex items-center gap-2">
              <Users className="size-4 text-signal" /> {reg.maxEntries} places
            </span>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-7xl gap-12 px-5 pt-14 md:px-8 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-20">
          {/* Overview */}
          <section>
            <Eyebrow>Overview</Eyebrow>
            <div className="mt-5 space-y-4 text-lg leading-relaxed text-dust">
              {event.description.length === 0 && <p className="text-paper">{event.blurb || 'Full event details are coming soon.'}</p>}
              {event.description.map((p, i) => (
                <p key={i} className={i === 0 ? 'text-paper' : ''}>
                  {p}
                </p>
              ))}
            </div>
            {event.organisers.length > 0 && (
              <p className="mt-6 font-mono text-xs uppercase tracking-widest text-smoke">
                Organisers · <span className="text-dust">{event.organisers.join(' · ')}</span>
              </p>
            )}
          </section>

          {notices.length > 0 && (
            <section>
              <Eyebrow>Race control</Eyebrow>
              <h2 className="mb-6 mt-3 font-display text-4xl font-extrabold uppercase">Announcements</h2>
              <AnnouncementList items={notices} full showEvent={false} />
            </section>
          )}

          {/* Schedule */}
          <section>
            <Eyebrow>Schedule</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-extrabold uppercase">
              {event.rounds.length > 1 ? `${event.rounds.length} rounds` : 'Event day'}
            </h2>
            <ol className="mt-6 border-t border-line">
              {event.rounds.map((r) => {
                const winner = r.results?.[0]?.status === 'finished' ? getDriver(event, r.results[0].driverId) : undefined
                return (
                  <li
                    key={r.round}
                    className={clsx(
                      'grid grid-cols-[56px_1fr] items-center gap-x-5 gap-y-1 border-b border-line py-5 sm:grid-cols-[56px_1fr_auto]',
                      r.status === 'next' && 'bg-signal/[0.06]',
                    )}
                  >
                    <span
                      className={clsx(
                        'row-span-2 flex size-12 items-center justify-center border font-display text-2xl font-black sm:row-span-1',
                        r.status === 'completed' && 'border-paper/40 text-paper',
                        r.status === 'next' && 'border-signal bg-signal text-ink',
                        r.status === 'scheduled' && 'border-line text-smoke',
                      )}
                    >
                      {r.round}
                    </span>
                    <div>
                      <p className="font-display text-2xl font-extrabold uppercase leading-none">{r.name}</p>
                      <p className="mt-1 text-sm text-dust">
                        {[r.venue, r.laps && `${r.laps} laps`].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <div className="text-sm sm:text-right">
                      <p className="font-mono text-xs tabular text-paper">{fmtWeekday(r.date)}</p>
                      {winner ? (
                        <p className="mt-1 flex items-center gap-1.5 text-dust sm:justify-end">
                          <Flag className="size-3.5 text-signal" /> {winner.name}
                        </p>
                      ) : r.status === 'next' ? (
                        <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-signal">
                          {daysUntil(r.date) > 1
                            ? `Next · in ${daysUntil(r.date)} days`
                            : daysUntil(r.date) === 1
                              ? 'Next · tomorrow'
                              : 'Next · today'}
                        </p>
                      ) : null}
                    </div>
                  </li>
                )
              })}
            </ol>
          </section>

          {/* Results */}
          {latest?.results && (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <Eyebrow>Latest classification</Eyebrow>
                  <h2 className="mt-3 font-display text-4xl font-extrabold uppercase">
                    {event.rounds.length > 1 ? `R${latest.round} · ` : ''}
                    {latest.name}
                  </h2>
                </div>
                <Link href={`/results?event=${event.slug}`} className="text-sm text-dust hover:text-signal">
                  Standings & all rounds →
                </Link>
              </div>
              <div className="mt-6 overflow-x-auto border border-line">
                <table className="w-full min-w-[560px] text-sm">
                  <thead>
                    <tr className="border-b border-line bg-pit text-left font-mono text-[10px] uppercase tracking-widest text-smoke">
                      <th className="px-4 py-3 font-normal">Pos</th>
                      <th className="px-4 py-3 font-normal">Driver</th>
                      <th className="px-4 py-3 font-normal">Car</th>
                      <th className="px-4 py-3 text-right font-normal">Time / Gap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {latest.results.map((res, i) => {
                      const d = getDriver(event, res.driverId)
                      return (
                        <tr key={res.driverId} className="border-b border-line-soft last:border-0">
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
                              <NationFlag code={d.country} className="text-[13px]" />
                              <span className="font-medium">{d.name}</span>
                              {res.team && <span className="hidden text-xs text-smoke sm:inline">{res.team}</span>}
                              {latest.fastestLap?.driverId === res.driverId && (
                                <span className="bg-amber/15 px-1.5 py-0.5 font-mono text-[10px] text-amber" title="Fastest lap">
                                  FL {fmtRaceTime(latest.fastestLap.timeMs)}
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
            </section>
          )}

          {/* Regulations */}
          {rs && (
          <section>
            <Eyebrow>Technical regulations</Eyebrow>
            <div className="mt-3 flex flex-wrap items-baseline gap-3">
              <h2 className="font-display text-4xl font-extrabold uppercase">{rs.name}</h2>
              <span className="border border-line px-2 py-0.5 font-mono text-xs text-dust">{rs.version}</span>
            </div>
            <p className="mt-3 max-w-2xl text-dust">{rs.summary}</p>
            <dl className="mt-6 grid grid-cols-2 border-l border-t border-line sm:grid-cols-4">
              {[
                ['Power-to-weight', `${rs.maxHpPerTonne} hp/t`],
                ['Max power', rs.tech.maxPowerEnabled ? `${rs.tech.maxPowerHp} hp` : 'No cap'],
                ['Min weight', `${rs.minWeightKg} kg`],
                ['Max displacement', `${(rs.maxDisplacementCc / 1000).toFixed(1)} L`],
                [
                  'Tyre limit',
                  rs.tech.tyreSpecEnabled ? `${rs.tech.tyreSpec.frontMaxMm}/${rs.tech.tyreSpec.rearMaxMm} mm` : `${rs.tyre.maxMm} mm`,
                ],
                ['Model years', `${rs.modelYear.min}–${rs.modelYear.max}`],
                ['Quality points', `≤ +${rs.maxQualityPoints}`],
                ['Price cap', rs.tech.priceCapEnabled ? `$${(rs.maxPrice / 1000).toFixed(rs.maxPrice % 1000 ? 1 : 0)}k` : 'No cap'],
              ].map(([k, v]) => (
                <div key={k} className="border-b border-r border-line p-4">
                  <dt className="font-mono text-[10px] uppercase tracking-widest text-smoke">{k}</dt>
                  <dd className="mt-1.5 font-display text-2xl font-extrabold uppercase leading-none">{v}</dd>
                </div>
              ))}
            </dl>
            <TechRules rs={rs} />
            <div className="mt-6 grid gap-6 md:grid-cols-[1fr_auto] md:items-start">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-smoke">Version history</p>
                <ol className="mt-3 space-y-3">
                  {rs.history.map((h, i) => (
                    <li key={h.version} className="flex gap-4 text-sm">
                      <span className={clsx('w-14 shrink-0 font-mono', i === 0 ? 'text-signal' : 'text-smoke')}>{h.version}</span>
                      <span className="w-24 shrink-0 font-mono text-xs leading-5 text-smoke tabular">{fmtDate(h.date)}</span>
                      <span className="text-dust">{h.note}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <Link
                href={`/tools?ruleset=${rs.id}#eligibility`}
                className="group flex items-center gap-2 border border-paper/30 px-4 py-3 text-sm hover:border-signal"
              >
                Check a car against {rs.name}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
            </div>
          </section>
          )}

          {/* Entry list */}
          <section>
            <Eyebrow>Entry list</Eyebrow>
            <h2 className="mt-3 font-display text-4xl font-extrabold uppercase">
              {event.entrants.length
                ? `${event.entrants.length} approved`
                : grid.length
                  ? `${grid.length} driver${grid.length === 1 ? '' : 's'} classified`
                  : 'Grid is empty'}
              {reg.entries > reg.approved && (
                <span className="ml-3 align-middle font-mono text-xs font-normal normal-case tracking-normal text-amber">
                  + {reg.entries - reg.approved} awaiting approval
                </span>
              )}
            </h2>
            {grid.length ? (
              <ul className="mt-6 grid gap-px border border-line bg-line sm:grid-cols-2">
                {grid.map((id, n) => {
                  const d = getDriver(event, id)
                  const st = standings.find((s) => s.driverId === id)
                  return (
                    <li key={id} className="flex items-center gap-4 bg-ink px-4 py-3.5">
                      <span className="w-10 font-display text-2xl font-black text-smoke tabular">{n + 1}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium">
                          <NationFlag code={d.country} className="mr-1.5 align-[-1px] text-[13px]" />
                          {d.name}
                        </p>
                        <p className="flex items-center gap-1.5 truncate text-xs text-dust">
                          {d.team && <TeamSwatch color={teamColor(d.team)} className="h-2.5" />}
                          {d.team || 'Privateer'} · {carFor(id, event)}
                        </p>
                      </div>
                      {st && st.starts > 0 && <span className="font-mono text-xs text-dust tabular">{st.points} pts</span>}
                    </li>
                  )
                })}
              </ul>
            ) : (
              <div className="mt-6 border border-dashed border-line p-10 text-center">
                <p className="text-dust">
                  {regState === 'not-yet' ? `Registration opens ${fmtDate(reg.opens)}. ` : ''}
                  {regState === 'open' ? 'Registration is open — enter from the panel on this page. ' : ''}Approved entries
                  appear here.
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start">
          <div className="border border-line bg-pit">
            <div className="kerb h-1.5" />
            <div className="p-6">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Registration</p>
              <div className="mt-4 flex items-end justify-between">
                <span className="font-display text-6xl font-black leading-none tabular">{reg.entries}</span>
                <span className="pb-1 font-mono text-sm text-dust">/ {reg.maxEntries} places</span>
              </div>
              <div className="mt-3 h-1.5 bg-line">
                <div className="h-full bg-signal" style={{ width: `${pct}%` }} />
              </div>
              <dl className="mt-6 space-y-3 text-sm">
                {[
                  ['Opens', fmtDate(reg.opens)],
                  ['Closes', fmtDate(reg.closes)],
                  ['Vehicle files due', fmtDate(reg.submissionDeadline)],
                  ...(rs?.gameVersion ? [['Game version', rs.gameVersion]] : []),
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line-soft pb-3">
                    <dt className="text-smoke">{k}</dt>
                    <dd className="text-right font-mono text-xs tabular text-paper">{v}</dd>
                  </div>
                ))}
              </dl>
              <EntryPanel
                eventId={event.id}
                path={`/events/${event.slug}`}
                state={regState}
                opens={fmtDate(reg.opens)}
                signedIn={!!viewer}
                myTeam={myTeam?.name ?? null}
                entry={
                  myEntry && {
                    id: myEntry.id,
                    status: myEntry.status,
                    car: myEntry.car,
                    team: myEntry.team,
                    teamId: myEntry.teamId,
                    notes: myEntry.notes,
                    reviewNote: myEntry.reviewNote,
                  }
                }
                canEdit={canEditEntry(regState)}
                canWithdraw={event.status !== 'completed'}
                vehicle={
                  myEntry
                    ? {
                        files: myFiles,
                        canUpload: uploadsOpen(
                          { status: event.status, submissionDeadline: reg.submissionDeadline },
                          myEntry.status,
                          today(),
                        ),
                        deadline: fmtDate(reg.submissionDeadline),
                      }
                    : undefined
                }
              />
            </div>
          </div>

          {event.documents.length > 0 && (
          <div className="border border-line">
            <p className="border-b border-line px-6 py-4 font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">
              Documents · {event.documents.length}
            </p>
            <ul>
              {event.documents.map((doc) => (
                <li key={doc.title} className="flex items-start gap-3 border-b border-line-soft px-6 py-4 last:border-0">
                  <FileText className="mt-0.5 size-4 shrink-0 text-signal" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-snug">{doc.title}</p>
                    <p className="mt-1 font-mono text-[11px] text-smoke">
                      {doc.version} · {fmtDate(doc.date)} · PDF {doc.size}
                    </p>
                  </div>
                  <span title="Downloads open with the document library" className="text-smoke">
                    <Download className="size-4" />
                  </span>
                </li>
              ))}
            </ul>
          </div>
          )}

          {standings.some((s) => s.starts) && event.rounds.length > 1 && (
            <Link href={`/results?event=${event.slug}`} className="group block border border-line p-6 hover:border-dust/50">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-smoke">Championship leader</p>
              <p className="mt-2 font-display text-3xl font-extrabold uppercase leading-none">
                {getDriver(event, standings[0].driverId).name}
              </p>
              <p className="mt-1 text-sm text-dust">
                {standings[0].points} pts · {standings[0].wins} win{standings[0].wins === 1 ? '' : 's'}
              </p>
            </Link>
          )}
        </aside>
      </div>
    </>
  )
}

/** Every construction, drivetrain, tyre, brake, aero and aid rule, as label/value rows. */
function TechRules({ rs }: { rs: Ruleset }) {
  const t = rs.tech
  const any = allowedLabel
  const brakes = (b: Ruleset['tech']['frontBrakes']) =>
    [any(b.types, BRAKE_TYPES), b.maxDiameterMm != null && `≤ ${b.maxDiameterMm} mm`, b.maxPistons != null && `≤ ${b.maxPistons} pistons`]
      .filter(Boolean)
      .join(' · ')
  const aero = t.aeroScoreEnabled
    ? `Aero score ≤ ${t.maxAeroScore} kg/m² (total downforce ÷ frontal area)`
    : [t.maxFrontalAreaM2 != null && `Frontal area ≤ ${t.maxFrontalAreaM2} m²`, t.maxDownforceKg != null && `Total downforce ≤ ${t.maxDownforceKg} kg`]
        .filter(Boolean)
        .join(' · ') || 'Unrestricted'
  const split = t.powerSplit
  const rows: [string, React.ReactNode][] = [
    ['Body type', any(t.bodyTypes, BODY_TYPES)],
    ['Chassis design', any(t.chassisDesigns, CHASSIS_DESIGNS)],
    ['Chassis material', any(t.chassisMaterials, CHASSIS_MATERIALS)],
    ['Panel material', any(t.panelMaterials, PANEL_MATERIALS)],
    ['Engine placement', any(t.enginePlacements, ENGINE_PLACEMENTS)],
    ['Aspiration', any(rs.aspirations, ALL_ASPIRATIONS)],
    ['Fuel', any(rs.fuels, ALL_FUELS)],
    ['Drive type', any(rs.drivetrains, ALL_DRIVETRAINS)],
  ]
  if (rs.drivetrains.some(isAwd) && (split.minFrontPct > 0 || split.maxFrontPct < 100))
    rows.push(['AWD power split', `${split.minFrontPct}–${split.maxFrontPct}% front`])
  rows.push(
    ['Gearbox', `${any(t.gearboxes, GEARBOXES)} · up to ${t.maxGears} gears`],
    ['Differential', any(t.differentials, DIFFERENTIALS)],
    ['Front suspension', any(t.frontSuspensions, SUSPENSIONS)],
    ['Rear suspension', any(t.rearSuspensions, SUSPENSIONS)],
    [
      'Tyre compounds',
      t.tyreCompounds.length >= ALL_TYRE_COMPOUNDS.length ? (
        'Any'
      ) : (
        <span className="grid gap-1">
          {compoundsByType(t.tyreCompounds).map((g) => (
            <span key={g.type}>
              <span className="text-smoke">{g.type}:</span> {g.compounds.length >= g.all ? 'any' : g.compounds.join(', ')}
            </span>
          ))}
        </span>
      ),
    ],
  )
  if (t.tyreSpecEnabled)
    rows.push([
      'Max tyre spec',
      `${t.tyreSpec.frontMaxMm} mm front · ${t.tyreSpec.rearMaxMm} mm rear · rims ≤ ${t.tyreSpec.maxRimIn} in · profile ≥ ${t.tyreSpec.minProfilePct}%`,
    ])
  rows.push(
    ['Rim material', any(t.rimMaterials, RIM_MATERIALS)],
    ['Front brakes', brakes(t.frontBrakes)],
    ['Rear brakes', brakes(t.rearBrakes)],
    ['Aero', aero],
    ['Traction aids', t.tractionAidsEnabled ? `Required: ${t.tractionAids.join(', ')}` : 'Not required'],
  )
  return (
    <dl className="mt-6 border-t border-line text-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="grid gap-1 border-b border-line py-2.5 sm:grid-cols-[180px_1fr] sm:gap-4">
          <dt className="font-mono text-[10px] uppercase leading-5 tracking-widest text-smoke">{k}</dt>
          <dd className="text-dust">{v}</dd>
        </div>
      ))}
    </dl>
  )
}
