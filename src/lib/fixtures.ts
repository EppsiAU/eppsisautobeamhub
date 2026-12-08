/**
 * Shared types, reference data (rulesets) and derived standings helpers.
 *
 * Events live in Netlify Database and are loaded through `src/lib/events.ts`;
 * the helpers here run on those query results. Teams, drivers and announcements
 * are still empty placeholders until their milestones (see PLAN.md).
 */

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
  history: { version: string; date: string; note: string }[]
}

export interface Round {
  round: number
  name: string
  venue: string
  date: string
  status: 'completed' | 'next' | 'scheduled'
  laps?: number
  /** [driverId, gap in seconds | 'DNF'] — first entry is the winner, gap is total race time */
  results?: [string, number | 'DNF'][]
  fastestLap?: { driverId: string; time: string }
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
  registration: { opens: string; closes: string; submissionDeadline: string; maxEntries: number; entries: number }
  rulesetId: string
  venueSummary: string
  image: string
  blurb: string
  description: string[]
  organisers: string[]
  rounds: Round[]
  documents: EventDoc[]
  entrants: string[]
  pointsSystem: number[]
}

export interface Driver {
  id: string
  name: string
  handle: string
  /** Nationality flag code (see src/lib/countries.ts), taken from the linked account. */
  country: string | null
  teamId: string | null
  number: number
  joined: string
}

export interface Team {
  id: string
  name: string
  short: string
  marque: string
  color: string
  founded: string
  base: string
  description: string
}

export interface Announcement {
  id: string
  date: string
  title: string
  tag: 'Regulations' | 'Results' | 'Registration' | 'Series' | 'Schedule'
  eventSlug?: string
  body: string
  author: string
}

export const DISCORD_URL = 'https://discord.com'

export const POINTS_STD = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

export const rulesets: Ruleset[] = [
  {
    id: 'ab-gt-26',
    name: 'Autobeam GT',
    version: 'rev C',
    summary: 'Front- or mid-engined grand tourers with a strict power-to-weight cap and progressive tyre allowance.',
    maxHpPerTonne: 312,
    minWeightKg: 1180,
    maxDisplacementCc: 5200,
    tyre: { frontBaseMm: 245, rearBaseMm: 275, refWeightKg: 1200, perHundredKgMm: 10, maxMm: 315 },
    modelYear: { min: 2012, max: 2026 },
    drivetrains: ['RWD', 'AWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Super unleaded', 'Premium unleaded'],
    maxQualityPoints: 3,
    maxPrice: 185000,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [
      { version: 'rev C', date: '2026-11-02', note: 'Power cap lowered from 320 to 312 hp/t after Round 1 balance review.' },
      { version: 'rev B', date: '2026-09-14', note: 'Rear tyre base widened to 275 mm; AWD permitted with 40 kg ballast.' },
      { version: 'rev A', date: '2026-08-01', note: 'Initial publication.' },
    ],
  },
  {
    id: 'ab-hill-open',
    name: 'Hillclimb Open',
    version: 'rev A',
    summary: 'Short-wheelbase road cars for timed mountain runs. Light, nimble and road-legal trims only.',
    maxHpPerTonne: 245,
    minWeightKg: 850,
    maxDisplacementCc: 2500,
    tyre: { frontBaseMm: 205, rearBaseMm: 215, refWeightKg: 950, perHundredKgMm: 10, maxMm: 245 },
    modelYear: { min: 1985, max: 2005 },
    drivetrains: ['FWD', 'RWD', 'AWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Regular unleaded', 'Super unleaded'],
    maxQualityPoints: 2,
    maxPrice: 42000,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [{ version: 'rev A', date: '2026-11-20', note: 'Initial publication.' }],
  },
  {
    id: 'ab-hatch-16',
    name: 'Hatch 1.6',
    version: 'rev B',
    summary: 'Front-wheel-drive hatchbacks under 1.6 litres. Spec-tyre racing on a budget.',
    maxHpPerTonne: 175,
    minWeightKg: 980,
    maxDisplacementCc: 1600,
    tyre: { frontBaseMm: 195, rearBaseMm: 195, refWeightKg: 1000, perHundredKgMm: 5, maxMm: 215 },
    modelYear: { min: 1995, max: 2015 },
    drivetrains: ['FWD'],
    aspirations: ['Naturally aspirated'],
    fuels: ['Regular unleaded'],
    maxQualityPoints: 0,
    maxPrice: 24500,
    gameVersion: 'Automation 4.3 · BeamNG 0.36',
    history: [
      { version: 'rev B', date: '2026-12-01', note: 'Model year window extended to 2015.' },
      { version: 'rev A', date: '2025-12-10', note: 'Initial publication.' },
    ],
  },
  {
    id: 'ab-endurance',
    name: 'Endurance Prototype',
    version: 'rev D',
    summary: 'Closed-cockpit prototypes built for reliability. Fuel economy and service intervals matter as much as pace.',
    maxHpPerTonne: 520,
    minWeightKg: 930,
    maxDisplacementCc: 4000,
    tyre: { frontBaseMm: 285, rearBaseMm: 315, refWeightKg: 950, perHundredKgMm: 15, maxMm: 345 },
    modelYear: { min: 2018, max: 2026 },
    drivetrains: ['RWD'],
    aspirations: ['Naturally aspirated', 'Turbocharged'],
    fuels: ['Race fuel'],
    maxQualityPoints: 5,
    maxPrice: 900000,
    gameVersion: 'Automation 4.3 · BeamNG 0.35',
    history: [
      { version: 'rev D', date: '2026-09-28', note: 'Minimum weight +20 kg; refuelling stops mandatory every 50 minutes.' },
      { version: 'rev C', date: '2025-10-03', note: 'Displacement limit reduced to 4.0 L.' },
    ],
  },
  {
    id: 'ab-touring',
    name: 'Touring Car',
    version: 'rev B',
    summary: 'Four-door saloons on a level playing field. Contact is expected, retirements are not.',
    maxHpPerTonne: 230,
    minWeightKg: 1250,
    maxDisplacementCc: 2000,
    tyre: { frontBaseMm: 235, rearBaseMm: 235, refWeightKg: 1250, perHundredKgMm: 5, maxMm: 255 },
    modelYear: { min: 2000, max: 2020 },
    drivetrains: ['FWD', 'RWD'],
    aspirations: ['Turbocharged'],
    fuels: ['Super unleaded'],
    maxQualityPoints: 1,
    maxPrice: 60000,
    gameVersion: 'Automation 4.3 · BeamNG 0.35',
    history: [
      { version: 'rev B', date: '2026-07-22', note: 'Turbocharged engines mandatory.' },
      { version: 'rev A', date: '2025-06-30', note: 'Initial publication.' },
    ],
  },
]

// Teams, drivers and announcements are empty until their milestones add real data.
export const teams: Team[] = []
export const drivers: Driver[] = []
export const announcements: Announcement[] = []

/* ──────────────────────────────────────────────────────────────
 * Lookups & derived data
 * ────────────────────────────────────────────────────────────── */

export const getDriver = (id: string) => drivers.find((d) => d.id === id)
export const getTeam = (id: string | null) => (id ? teams.find((t) => t.id === id) : undefined)
export const getRuleset = (id: string) => rulesets.find((r) => r.id === id)

/** Name of the car a driver entered in an event. Placeholder until vehicle submissions (milestone 6). */
export function carFor(_driverId: string, _event: CompEvent): string {
  return '—'
}

export interface StandingRow {
  driverId: string
  points: number
  wins: number
  podiums: number
  starts: number
  best: number | null
  perRound: (number | null)[]
}

export function driverStandings(event: CompEvent): StandingRow[] {
  const map = new Map<string, StandingRow>()
  for (const id of event.entrants) {
    map.set(id, { driverId: id, points: 0, wins: 0, podiums: 0, starts: 0, best: null, perRound: event.rounds.map(() => null) })
  }
  event.rounds.forEach((round, ri) => {
    round.results?.forEach(([id, gap], pos) => {
      const row = map.get(id)
      if (!row) return
      row.starts++
      const finished = gap !== 'DNF'
      const pts = finished ? (event.pointsSystem[pos] ?? 0) + (round.fastestLap?.driverId === id && pos < 10 ? 1 : 0) : 0
      row.points += pts
      row.perRound[ri] = finished ? pts : -1
      if (finished && pos === 0) row.wins++
      if (finished && pos < 3) row.podiums++
      if (finished && (row.best === null || pos + 1 < row.best)) row.best = pos + 1
    })
  })
  return [...map.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || (a.best ?? 99) - (b.best ?? 99))
}

export interface TeamStandingRow {
  teamId: string
  points: number
  wins: number
  drivers: string[]
}

export function teamStandings(event: CompEvent): TeamStandingRow[] {
  const map = new Map<string, TeamStandingRow>()
  for (const row of driverStandings(event)) {
    const d = getDriver(row.driverId)
    if (!d?.teamId) continue
    const t = map.get(d.teamId) ?? { teamId: d.teamId, points: 0, wins: 0, drivers: [] }
    t.points += row.points
    t.wins += row.wins
    t.drivers.push(d.id)
    map.set(d.teamId, t)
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
  const rows = new Map<string, { teamId: string; points: number; wins: number; podiums: number; titles: number }>()
  for (const t of teams) rows.set(t.id, { teamId: t.id, points: 0, wins: 0, podiums: 0, titles: 0 })
  for (const ev of events) {
    const st = driverStandings(ev)
    for (const r of st) {
      const tid = getDriver(r.driverId)?.teamId
      if (!tid) continue
      const row = rows.get(tid)!
      row.points += r.points
      row.wins += r.wins
      row.podiums += r.podiums
    }
    if (ev.status === 'completed') {
      const champ = teamStandings(ev)[0]
      if (champ) rows.get(champ.teamId)!.titles++
    }
  }
  return [...rows.values()].sort((a, b) => b.points - a.points)
}

export const eventsWithResults = (events: CompEvent[]) => events.filter((e) => e.rounds.some((r) => r.results))
