import { and, asc, count, desc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db'
import { eventEntries, events, teams, users } from '../../db/schema'
import { ACTIVE_ENTRY_STATUSES, toEntryStatus } from './entry-rules'

/** The team name to show for an entry: the team's current name, or the name it had when the entry was made. */
const teamLabel = (r: { currentTeam: string | null; teamName: string }) => r.currentTeam ?? r.teamName

const entryFields = {
  id: eventEntries.id,
  eventId: eventEntries.eventId,
  userId: eventEntries.userId,
  teamId: eventEntries.teamId,
  teamName: eventEntries.teamName,
  currentTeam: teams.name,
  car: eventEntries.car,
  notes: eventEntries.notes,
  status: eventEntries.status,
  reviewNote: eventEntries.reviewNote,
  createdAt: eventEntries.createdAt,
  updatedAt: eventEntries.updatedAt,
}

/** Active (pending + approved) entries for several events, with each driver's account details. */
export async function activeEntriesFor(eventIds: number[]) {
  if (!eventIds.length) return []
  const rows = await db
    .select({
      ...entryFields,
      username: users.username,
      displayName: users.displayName,
      nationality: users.nationality,
    })
    .from(eventEntries)
    .innerJoin(users, eq(eventEntries.userId, users.id))
    .leftJoin(teams, eq(eventEntries.teamId, teams.id))
    .where(and(inArray(eventEntries.eventId, eventIds), inArray(eventEntries.status, ACTIVE_ENTRY_STATUSES)))
    .orderBy(asc(eventEntries.createdAt))
  return rows.map((r) => ({ ...r, team: teamLabel(r), status: toEntryStatus(r.status) }))
}

/** Every entry for one event (rejected included), for the organiser's entries page. */
export async function entriesForEvent(eventId: number) {
  const rows = await db
    .select({
      ...entryFields,
      username: users.username,
      displayName: users.displayName,
      nationality: users.nationality,
    })
    .from(eventEntries)
    .innerJoin(users, eq(eventEntries.userId, users.id))
    .leftJoin(teams, eq(eventEntries.teamId, teams.id))
    .where(eq(eventEntries.eventId, eventId))
    .orderBy(asc(eventEntries.createdAt))
  return rows.map((r) => ({ ...r, team: teamLabel(r), status: toEntryStatus(r.status) }))
}

/** A driver's own entry for an event, if they've registered. */
export async function entryFor(eventId: number, userId: number) {
  const [row] = await db
    .select(entryFields)
    .from(eventEntries)
    .leftJoin(teams, eq(eventEntries.teamId, teams.id))
    .where(and(eq(eventEntries.eventId, eventId), eq(eventEntries.userId, userId)))
    .limit(1)
  return row ? { ...row, team: teamLabel(row), status: toEntryStatus(row.status) } : null
}

/** Every entry a driver has made, newest event first. */
export async function entriesForUser(userId: number) {
  const rows = await db
    .select({
      ...entryFields,
      slug: events.slug,
      eventName: events.name,
      eventStatus: events.status,
      startDate: events.startDate,
      endDate: events.endDate,
      regOpens: events.regOpens,
      regCloses: events.regCloses,
      maxEntries: events.maxEntries,
    })
    .from(eventEntries)
    .innerJoin(events, eq(eventEntries.eventId, events.id))
    .leftJoin(teams, eq(eventEntries.teamId, teams.id))
    .where(eq(eventEntries.userId, userId))
    .orderBy(desc(events.startDate))
  return rows.map((r) => ({ ...r, team: teamLabel(r), status: toEntryStatus(r.status) }))
}

/** Places taken (pending + approved entries) for an event. */
export async function placesTaken(eventId: number) {
  const [{ n }] = await db
    .select({ n: count() })
    .from(eventEntries)
    .where(and(eq(eventEntries.eventId, eventId), inArray(eventEntries.status, ACTIVE_ENTRY_STATUSES)))
  return n
}

/** Pending-entry counts per event, for the race control events list. */
export async function pendingCounts(eventIds: number[]) {
  if (!eventIds.length) return new Map<number, number>()
  const rows = await db
    .select({ eventId: eventEntries.eventId, n: count() })
    .from(eventEntries)
    .where(and(inArray(eventEntries.eventId, eventIds), eq(eventEntries.status, 'pending')))
    .groupBy(eventEntries.eventId)
  return new Map(rows.map((r) => [r.eventId, r.n]))
}
