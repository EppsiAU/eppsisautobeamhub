/**
 * Shared types and derived standings helpers.
 *
 * Events, rounds, results and rulesets live in Netlify Database and are loaded through
 * `src/lib/events.ts` and `src/lib/rulesets.ts`; the helpers here run on those query results.
 * Announcements are loaded through `src/lib/announcements.ts`.
 */

import type { RulesetTech } from './tech'

export type EventStatus = 'registration' | 'upcoming' | 'live' | 'completed'
export type Discipline = 'Circuit' | 'Hillclimb' | 'Endurance' | 'Sprint'

export const EVENT_STATUSES: EventStatus[] = ['upcoming', 'registration', 'live', 'completed']
export const DISCIPLINES: Discipline[] = ['Circuit', 'Hillclimb', 'Sprint', 'Endurance']

export interface Ruleset {
  id: string
  name: string
  version: string
  summary: string
  /** Maximum power-to-weight in hp per tonne (kerb weight, no driver) */
  maxHpPerTonne: number
  minWeightKg: number
  maxDisplacementCc: number
  /** Tyre width formula: base + perHundredKg × (weight − refWeight)/100, floored to 5 mm, clamped to max */
  tyre: { frontBaseMm: number; rearBaseMm: number; refWeightKg: number; perHundredKgMm: number; maxMm: number }
  modelYear: { min: number; max: number }
  drivetrains: string[]
  aspirations: string[]
  fuels: string[]
  maxQualityPoints: number
  maxPrice: number
  gameVersion: string
  /** Construction, drivetrain, tyre, brake, aero and aid restrictions (see src/lib/tech.ts). */
  tech: RulesetTech
  history: { version: string; date: string; note: string }[]
}

export type ResultStatus = 'finished' | 'dnf' | 'dsq'

export interface RaceResult {
  /** `u<userId>` for drivers with an account, `n:<name>` otherwise — stable across events. */
  driverId: string
  status: ResultStatus
  /** Winner: total race time; everyone else: gap to the winner. Milliseconds. */
  timeMs: number | null
  lapsDown: number
  team: string
  car: string
}

export interface Round {
  round: number
  name: string
  venue: string
  date: string
  status: 'completed' | 'next' | 'scheduled'
  laps?: number
  /** Published classification in finishing order; first entry is the winner. */
  results?: RaceResult[]
  fastestLap?: { driverId: string; timeMs: number }
}

export interface EventDoc {
  title: string
  kind: 'Supplementary Regulations' | 'Technical Regulations' | 'Schedule' | 'Bulletin' | 'Entry List'
  version: string
  date: string
  size: string
}

export interface CompEvent {
  id: number
  slug: string
  name: string
  series: string
  discipline: Discipline
  className: string
  status: EventStatus
  start: string
  end: string
  /** `entries` = places taken (pending + approved online entries); `approved` = confirmed entries. */
  registration: {
    opens: string
    closes: string
    submissionDeadline: string
    maxEntries: number
    entries: number
    approved: number
  }
  /** Account that created the event — the organiser who can manage it (admins manage every event). */
  ownerId: number | null
  rulesetId: string
  /** Name and current version of the event's ruleset (null if it's missing). */
  ruleset: { name: string; version: string } | null
  venueSummary: string
  image: string
  blurb: string
  description: string[]
  organisers: string[]
  rounds: Round[]
  documents: EventDoc[]
  /** Driver ids (`u<userId>`) of approved entries, in registration order. */
  entrants: string[]
  pointsSystem: number[]
  /** Everyone who appears in this event's published results, keyed by driverId. */
  drivers: Record<string, Driver>
}

export interface Driver {
  id: string
  name: string
  /** Account username, if the driver has an account. */
  handle: string | null
  /** Nationality flag code (see src/lib/countries.ts). */
  country: string | null
  /** Team the driver raced for most recently in this event ('' for privateers). */
  team: string
  /** Car the driver raced most recently in this event. */
  car: string
}

export interface Announcement {
  id: number
  /** Publication date, YYYY-MM-DD. */
  date: string
  /** Changed after it was first published. */
  edited: boolean
  title: string
  tag: 'General' | 'Regulations' | 'Registration' | 'Schedule' | 'Results' | 'Series'
  pinned: boolean
  eventId: number | null
  eventSlug?: string
  eventName?: string
  /** Paragraphs separated by blank lines. */
  body: string
  author: string
}

export const DISCORD_URL = 'https://discord.gg/zYvPVp6TaT'

export const POINTS_STD = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

/** Options offered by the ruleset editor and the eligibility checker. */
export const ALL_DRIVETRAINS = ['FWD', 'RWD', 'AWD Viscous', 'AWD Helical', 'AWD On Demand', 'AWD Advanced']
export const ALL_ASPIRATIONS = ['Naturally aspirated', 'Turbocharged', 'Supercharged']
export const ALL_FUELS = ['Regular unleaded', 'Super unleaded', 'Premium unleaded', 'Race fuel', 'Diesel', 'E85']

/* ──────────────────────────────────────────────────────────────
 * Lookups & derived data
 * ────────────────────────────────────────────────────────────── */

const UNKNOWN: Driver = { id: '', name: 'Unknown driver', handle: null, country: null, team: '', car: '' }

export const getDriver = (event: CompEvent, id: string): Driver => event.drivers[id] ?? { ...UNKNOWN, id }

/** The newest details for a driver across several events (later events win). */
export function driverAcross(events: CompEvent[], id: string): Driver {
  let found: Driver | undefined
  for (const e of [...events].sort((a, b) => a.start.localeCompare(b.start))) found = e.drivers[id] ?? found
  return found ?? { ...UNKNOWN, id }
}

/** Name of the car a driver entered in an event, from their latest result. */
export function carFor(driverId: string, event: CompEvent): string {
  return event.drivers[driverId]?.car || '—'
}

const teamKey = (name: string) => name.trim().toLowerCase()

/** A stable colour for a team name, so the same team always gets the same swatch. */
export function teamColor(name: string) {
  let h = 0
  for (const ch of teamKey(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return `hsl(${h % 360} 70% 58%)`
}

export interface StandingRow {
  driverId: string
  points: number
  wins: number
  podiums: number
  starts: number
  best: number | null
  /** Points per round; null = didn't take part, -1 = DNF, -2 = DSQ. */
  perRound: (number | null)[]
}

/** Points a result scores: finishers by position, +1 for fastest lap inside the top ten. */
export function pointsFor(event: CompEvent, round: Round, pos: number) {
  const r = round.results?.[pos]
  if (!r || r.status !== 'finished') return 0
  return (event.pointsSystem[pos] ?? 0) + (round.fastestLap?.driverId === r.driverId && pos < 10 ? 1 : 0)
}

export function driverStandings(event: CompEvent): StandingRow[] {
  const map = new Map<string, StandingRow>()
  const rowFor = (id: string) => {
    let row = map.get(id)
    if (!row) {
      row = { driverId: id, points: 0, wins: 0, podiums: 0, starts: 0, best: null, perRound: event.rounds.map(() => null) }
      map.set(id, row)
    }
    return row
  }
  for (const id of event.entrants) rowFor(id)
  event.rounds.forEach((round, ri) => {
    round.results?.forEach((res, pos) => {
      const row = rowFor(res.driverId)
      row.starts++
      const finished = res.status === 'finished'
      const pts = pointsFor(event, round, pos)
      row.points += pts
      row.perRound[ri] = finished ? pts : res.status === 'dsq' ? -2 : -1
      if (finished && pos === 0) row.wins++
      if (finished && pos < 3) row.podiums++
      if (finished && (row.best === null || pos + 1 < row.best)) row.best = pos + 1
    })
  })
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || (a.best ?? 99) - (b.best ?? 99))
}

export interface TeamStandingRow {
  /** Lowercased team name. */
  teamId: string
  name: string
  color: string
  points: number
  wins: number
  podiums: number
  drivers: string[]
}

/** Teams score whatever their drivers scored while driving for them. */
export function teamStandings(event: CompEvent): TeamStandingRow[] {
  const map = new Map<string, TeamStandingRow>()
  for (const round of event.rounds) {
    round.results?.forEach((res, pos) => {
      if (!res.team.trim()) return
      const key = teamKey(res.team)
      const t = map.get(key) ?? { teamId: key, name: res.team.trim(), color: teamColor(res.team), points: 0, wins: 0, podiums: 0, drivers: [] }
      t.points += pointsFor(event, round, pos)
      if (res.status === 'finished' && pos === 0) t.wins++
      if (res.status === 'finished' && pos < 3) t.podiums++
      if (!t.drivers.includes(res.driverId)) t.drivers.push(res.driverId)
      map.set(key, t)
    })
  }
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

/** All-time ranking across every event with results. */
export function careerRankings(events: CompEvent[]) {
  const rows = new Map<string, { driverId: string; points: number; wins: number; podiums: number; starts: number; events: number }>()
  for (const ev of events) {
    const st = driverStandings(ev)
    for (const r of st) {
      if (!r.starts) continue
      const c = rows.get(r.driverId) ?? { driverId: r.driverId, points: 0, wins: 0, podiums: 0, starts: 0, events: 0 }
      c.points += r.points
      c.wins += r.wins
      c.podiums += r.podiums
      c.starts += r.starts
      c.events++
      rows.set(r.driverId, c)
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

export function teamCareerRankings(events: CompEvent[]) {
  const rows = new Map<
    string,
    { teamId: string; name: string; color: string; points: number; wins: number; podiums: number; titles: number; events: number }
  >()
  for (const ev of events) {
    const st = teamStandings(ev)
    for (const t of st) {
      const row = rows.get(t.teamId) ?? { teamId: t.teamId, name: t.name, color: t.color, points: 0, wins: 0, podiums: 0, titles: 0, events: 0 }
      row.points += t.points
      row.wins += t.wins
      row.podiums += t.podiums
      row.events++
      rows.set(t.teamId, row)
    }
    if (ev.status === 'completed' && st[0]) rows.get(st[0].teamId)!.titles++
  }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.wins - a.wins)
}

export const eventsWithResults = (events: CompEvent[]) => events.filter((e) => e.rounds.some((r) => r.results))
