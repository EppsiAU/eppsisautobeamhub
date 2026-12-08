'use server'

import { revalidatePath } from 'next/cache'
import { and, count, eq, inArray } from 'drizzle-orm'
import { db } from '../../../db'
import { eventEntries, events } from '../../../db/schema'
import { requireEventManager, requireUser } from '@/lib/auth'
import { getMembership } from '@/lib/teams'
import { today } from '@/lib/format'
import { purgeEntryFiles } from '@/lib/vehicle-files'
import type { EventStatus } from '@/lib/fixtures'
import {
  ACTIVE_ENTRY_STATUSES,
  canEditEntry,
  parseEntryForm,
  registrationState,
  REVIEW_NOTE_MAX,
  toEntryStatus,
} from '@/lib/entry-rules'
import type { FormState } from './admin'

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}
const num = (form: FormData, key: string) => {
  const n = Number(str(form, key))
  return Number.isInteger(n) && n > 0 ? n : null
}

const refresh = () => revalidatePath('/', 'layout')

const CLOSED_MESSAGE = {
  'not-yet': 'Registration for this event hasn’t opened yet.',
  closed: 'Registration for this event has closed.',
  full: 'This event is full.',
} as const

/** The team to enter under: the driver's current team, if they asked for it. */
async function teamFor(userId: number, withTeam: boolean) {
  if (!withTeam) return { teamId: null, teamName: '' }
  const m = await getMembership(userId)
  return m ? { teamId: m.teamId, teamName: m.name } : { teamId: null, teamName: '' }
}

export async function registerForEvent(_prev: FormState, form: FormData): Promise<FormState> {
  const eventId = num(form, 'eventId')
  const user = await requireUser(str(form, 'next') || '/events')
  if (!eventId) return { error: 'That event no longer exists.' }
  const parsed = parseEntryForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }
  const { car, notes, withTeam } = parsed.value
  const team = await teamFor(user.id, withTeam)

  const result = await db.transaction(async (tx): Promise<FormState> => {
    // Lock the event row so two drivers can't both take the last place.
    const [e] = await tx
      .select({
        status: events.status,
        regOpens: events.regOpens,
        regCloses: events.regCloses,
        maxEntries: events.maxEntries,
        name: events.name,
      })
      .from(events)
      .where(eq(events.id, eventId))
      .for('update')
    if (!e) return { error: 'That event no longer exists.' }
    const [{ n }] = await tx
      .select({ n: count() })
      .from(eventEntries)
      .where(and(eq(eventEntries.eventId, eventId), inArray(eventEntries.status, ACTIVE_ENTRY_STATUSES)))
    const state = registrationState({ ...e, status: e.status as EventStatus }, n, today())
    if (state !== 'open') return { error: CLOSED_MESSAGE[state] }

    const [row] = await tx
      .insert(eventEntries)
      .values({ eventId, userId: user.id, car, notes, ...team })
      .onConflictDoNothing()
      .returning({ id: eventEntries.id })
    if (!row) return { error: 'You’ve already entered this event.' }
    return { ok: `You’re entered for ${e.name}. The organisers will review your entry.` }
  })
  if (result.ok) refresh()
  return result
}

export async function updateEntry(_prev: FormState, form: FormData): Promise<FormState> {
  const user = await requireUser('/my-entries')
  const entryId = num(form, 'entryId')
  const parsed = parseEntryForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }
  const [found] = entryId
    ? await db
        .select({
          status: eventEntries.status,
          eventId: eventEntries.eventId,
          eventStatus: events.status,
          regOpens: events.regOpens,
          regCloses: events.regCloses,
          maxEntries: events.maxEntries,
        })
        .from(eventEntries)
        .innerJoin(events, eq(eventEntries.eventId, events.id))
        .where(and(eq(eventEntries.id, entryId), eq(eventEntries.userId, user.id)))
        .limit(1)
    : []
  if (!found) return { error: 'That entry no longer exists.' }
  if (toEntryStatus(found.status) === 'rejected') return { error: 'This entry wasn’t accepted, so it can’t be changed.' }
  // Capacity doesn't matter for an existing entry, so only the dates and status are checked.
  const state = registrationState({ ...found, status: found.eventStatus as EventStatus }, 0, today())
  if (!canEditEntry(state)) return { error: 'Registration has closed, so entries can’t be changed. Contact the organisers.' }

  const team = await teamFor(user.id, parsed.value.withTeam)
  await db
    .update(eventEntries)
    .set({ car: parsed.value.car, notes: parsed.value.notes, ...team, updatedAt: new Date() })
    .where(eq(eventEntries.id, entryId!))
  refresh()
  return { ok: 'Entry updated.' }
}

/** Drivers can withdraw a pending or approved entry until the event is over. */
export async function withdrawEntry(form: FormData) {
  const user = await requireUser('/my-entries')
  const entryId = num(form, 'entryId')
  if (!entryId) return
  const [found] = await db
    .select({ status: eventEntries.status, eventStatus: events.status })
    .from(eventEntries)
    .innerJoin(events, eq(eventEntries.eventId, events.id))
    .where(and(eq(eventEntries.id, entryId), eq(eventEntries.userId, user.id)))
    .limit(1)
  if (!found || toEntryStatus(found.status) === 'rejected' || found.eventStatus === 'completed') return
  await purgeEntryFiles(entryId)
  await db.delete(eventEntries).where(eq(eventEntries.id, entryId))
  refresh()
}

/** Organiser review: approve, reject (with an optional note) or reset an entry to pending. */
export async function reviewEntry(form: FormData) {
  const entryId = num(form, 'entryId')
  const status = toEntryStatus(str(form, 'status'))
  const note = str(form, 'note').trim().slice(0, REVIEW_NOTE_MAX)
  if (!entryId) return
  const [entry] = await db.select({ eventId: eventEntries.eventId }).from(eventEntries).where(eq(eventEntries.id, entryId)).limit(1)
  if (!entry) return
  await requireEventManager(entry.eventId)
  await db
    .update(eventEntries)
    .set({ status, reviewNote: status === 'approved' ? '' : note, updatedAt: new Date() })
    .where(eq(eventEntries.id, entryId))
  refresh()
}

/** Organisers can take an entry off the list entirely (the driver can then register again). */
export async function removeEntry(form: FormData) {
  const entryId = num(form, 'entryId')
  if (!entryId) return
  const [entry] = await db.select({ eventId: eventEntries.eventId }).from(eventEntries).where(eq(eventEntries.id, entryId)).limit(1)
  if (!entry) return
  await requireEventManager(entry.eventId)
  await purgeEntryFiles(entryId)
  await db.delete(eventEntries).where(eq(eventEntries.id, entryId))
  refresh()
}
