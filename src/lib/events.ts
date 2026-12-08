import { asc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db'
import { events, rounds, type EventRow, type RoundRow } from '../../db/schema'
import { POINTS_STD, type CompEvent, type Discipline, type EventStatus, type Round } from './fixtures'

const paragraphs = (s: string) =>
  s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

function toCompEvent(e: EventRow, rs: RoundRow[]): CompEvent {
  const status = e.status as EventStatus
  // In a running event, the first round not yet completed is "next".
  const nextIdx = status === 'live' ? rs.findIndex((r) => r.status !== 'completed') : -1
  const mapped: Round[] = rs.map((r, i) => ({
    round: r.round,
    name: r.name,
    venue: r.venue,
    date: r.date,
    status: r.status === 'completed' ? 'completed' : i === nextIdx ? 'next' : 'scheduled',
    laps: r.laps ?? undefined,
  }))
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
    // Entries come with event registration (milestone 5).
    registration: {
      opens: e.regOpens,
      closes: e.regCloses,
      submissionDeadline: e.submissionDeadline,
      maxEntries: e.maxEntries,
      entries: 0,
    },
    rulesetId: e.rulesetId,
    venueSummary: e.venueSummary,
    image: e.image,
    blurb: e.blurb,
    description: paragraphs(e.description),
    organisers: e.organisers,
    rounds: mapped,
    documents: [],
    entrants: [],
    pointsSystem: POINTS_STD.map((p) => p * e.pointsMultiplier),
  }
}

async function withRounds(rows: EventRow[]) {
  if (!rows.length) return []
  const rs = await db
    .select()
    .from(rounds)
    .where(inArray(rounds.eventId, rows.map((r) => r.id)))
    .orderBy(asc(rounds.round))
  return rows.map((e) => toCompEvent(e, rs.filter((r) => r.eventId === e.id)))
}

export async function listEvents(): Promise<CompEvent[]> {
  return withRounds(await db.select().from(events).orderBy(asc(events.startDate)))
}

export async function getEventBySlug(slug: string): Promise<CompEvent | undefined> {
  const [row] = await withRounds(await db.select().from(events).where(eq(events.slug, slug)).limit(1))
  return row
}

/** Raw rows for the admin editor. */
export async function getEventForEdit(id: number) {
  const [e] = await db.select().from(events).where(eq(events.id, id)).limit(1)
  if (!e) return undefined
  const rs = await db.select().from(rounds).where(eq(rounds.eventId, id)).orderBy(asc(rounds.round))
  return { event: e, rounds: rs }
}
