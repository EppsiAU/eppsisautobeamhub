import { asc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db'
import { events, roundResults, rounds, rulesets, users, type EventRow, type RoundResultRow, type RoundRow } from '../../db/schema'
import { activeEntriesFor } from './entries'
import { POINTS_STD, type CompEvent, type Discipline, type Driver, type EventStatus, type RaceResult, type Round } from './fixtures'

const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

type ActiveEntry = Awaited<ReturnType<typeof activeEntriesFor>>[number]

type ResultWithUser = RoundResultRow & { username: string | null; displayName: string | null; userNationality: string | null }

/** Drivers with accounts are keyed by account so renames and repeat entries stay one driver. */
export const driverKey = (r: { userId: number | null; driverName: string }) =>
  r.userId !== null ? `u${r.userId}` : `n:${r.driverName.trim().toLowerCase()}`

function toCompEvent(
  e: EventRow,
  rs: RoundRow[],
  results: ResultWithUser[],
  ruleset: CompEvent['ruleset'],
  entries: ActiveEntry[],
): CompEvent {
  const status = e.status as EventStatus
  // In a running event, the first round not yet completed is "next".
  const nextIdx = status === 'live' ? rs.findIndex((r) => r.status !== 'completed') : -1
  const drivers: Record<string, Driver> = {}
  // Approved entries are the entry list; their details are overwritten by any published results below.
  const approved = entries.filter((x) => x.status === 'approved')
  for (const x of approved) {
    const id = driverKey({ userId: x.userId, driverName: x.displayName })
    drivers[id] = { id, name: x.displayName, handle: x.username, country: x.nationality, team: x.team, car: x.car }
  }

  const mapped: Round[] = rs.map((r, i) => {
    const own = r.resultsPublished ? results.filter((x) => x.roundId === r.id) : []
    let fastestLap: Round['fastestLap']
    const list: RaceResult[] = own.map((x) => {
      const id = driverKey(x)
      // Rounds are in order, so later rounds overwrite earlier team/car details.
      drivers[id] = {
        id,
        name: x.displayName ?? x.driverName,
        handle: x.username,
        country: x.userId !== null ? x.userNationality : x.nationality,
        team: x.team,
        car: x.car,
      }
      if (x.fastestLapMs != null) fastestLap = { driverId: id, timeMs: x.fastestLapMs }
      return {
        driverId: id,
        status: x.status === 'dnf' || x.status === 'dsq' ? x.status : 'finished',
        timeMs: x.timeMs,
        lapsDown: x.lapsDown,
        team: x.team,
        car: x.car,
      }
    })
    return {
      round: r.round,
      name: r.name,
      venue: r.venue,
      date: r.date,
      status: r.status === 'completed' ? 'completed' : i === nextIdx ? 'next' : 'scheduled',
      laps: r.laps ?? undefined,
      results: list.length ? list : undefined,
      fastestLap,
    }
  })

  return {
    id: e.id,
    slug: e.slug,
    name: e.name,
    series: e.series,
    discipline: e.discipline as Discipline,
    className: e.className,
    status,
    start: e.startDate,
    end: e.endDate,
    registration: {
      opens: e.regOpens,
      closes: e.regCloses,
      submissionDeadline: e.submissionDeadline,
      maxEntries: e.maxEntries,
      entries: entries.length,
      approved: approved.length,
    },
    ownerId: e.createdBy,
    rulesetId: e.rulesetId,
    ruleset,
    venueSummary: e.venueSummary,
    image: e.image,
    blurb: e.blurb,
    description: paragraphs(e.description),
    organisers: e.organisers,
    rounds: mapped,
    documents: [],
    entrants: approved.map((x) => driverKey({ userId: x.userId, driverName: x.displayName })),
    pointsSystem: POINTS_STD.map((p) => p * e.pointsMultiplier),
    drivers,
  }
}

async function resultsFor(roundIds: number[]): Promise<ResultWithUser[]> {
  if (!roundIds.length) return []
  const rows = await db
    .select({
      result: roundResults,
      username: users.username,
      displayName: users.displayName,
      userNationality: users.nationality,
    })
    .from(roundResults)
    .leftJoin(users, eq(roundResults.userId, users.id))
    .where(inArray(roundResults.roundId, roundIds))
    .orderBy(asc(roundResults.position))
  return rows.map((r) => ({ ...r.result, username: r.username, displayName: r.displayName, userNationality: r.userNationality }))
}

async function hydrate(rows: EventRow[]) {
  if (!rows.length) return []
  const [rs, names] = await Promise.all([
    db
      .select()
      .from(rounds)
      .where(inArray(rounds.eventId, rows.map((r) => r.id)))
      .orderBy(asc(rounds.round)),
    db
      .select({ id: rulesets.id, name: rulesets.name, version: rulesets.version })
      .from(rulesets)
      .where(inArray(rulesets.id, [...new Set(rows.map((r) => r.rulesetId))])),
  ])
  const [results, entries] = await Promise.all([
    resultsFor(rs.filter((r) => r.resultsPublished).map((r) => r.id)),
    activeEntriesFor(rows.map((r) => r.id)),
  ])
  return rows.map((e) =>
    toCompEvent(
      e,
      rs.filter((r) => r.eventId === e.id),
      results,
      names.find((n) => n.id === e.rulesetId) ?? null,
      entries.filter((x) => x.eventId === e.id),
    ),
  )
}

export async function listEvents(): Promise<CompEvent[]> {
  return hydrate(await db.select().from(events).orderBy(asc(events.startDate)))
}

export async function getEventBySlug(slug: string): Promise<CompEvent | undefined> {
  const [row] = await hydrate(await db.select().from(events).where(eq(events.slug, slug)).limit(1))
  return row
}

/** Raw rows for the admin editor. */
export async function getEventForEdit(id: number) {
  const [e] = await db.select().from(events).where(eq(events.id, id)).limit(1)
  if (!e) return undefined
  const rs = await db.select().from(rounds).where(eq(rounds.eventId, id)).orderBy(asc(rounds.round))
  return { event: e, rounds: rs }
}

/** An event's rounds with every saved result (drafts included), for the admin results editor. */
export async function getEventResultsForEdit(id: number) {
  const found = await getEventForEdit(id)
  if (!found) return undefined
  const results = await resultsFor(found.rounds.map((r) => r.id))
  return {
    ...found,
    rounds: found.rounds.map((r) => ({ ...r, results: results.filter((x) => x.roundId === r.id) })),
  }
}
