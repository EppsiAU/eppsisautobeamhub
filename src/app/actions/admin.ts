'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { and, eq, inArray, like, ne, or, sql } from 'drizzle-orm'
import { db } from '../../../db'
import { events, rounds, rulesets, sessions, users } from '../../../db/schema'
import { requireAdmin, requireStaff } from '@/lib/auth'
import { hashPassword } from '@/lib/password'
import { parseEventForm, uploadedImageKey, type RoundInput } from '@/lib/event-rules'
import { deleteHeaderImageIfUnused, headerImageExists } from '@/lib/event-images'
import { purgeEventFiles } from '@/lib/vehicle-files'
import {
  canManageEvent,
  checkDisplayName,
  checkNationality,
  checkPassword,
  checkUsername,
  OWNER_USERNAME,
  ROLE_LABEL,
  toRole,
} from '@/lib/account-rules'

export type FormState = { error?: string; ok?: string }

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}

const refreshPublic = () => {
  revalidatePath('/', 'layout')
}

/** First free slug: `base`, `base-2`, `base-3`… ignoring the event being edited. */
async function uniqueSlug(base: string, ignoreId?: number) {
  const taken = await db
    .select({ slug: events.slug })
    .from(events)
    .where(
      and(
        or(eq(events.slug, base), like(events.slug, `${base}-%`)),
        ignoreId ? ne(events.id, ignoreId) : undefined,
      ),
    )
  const set = new Set(taken.map((t) => t.slug))
  if (!set.has(base)) return base
  for (let i = 2; ; i++) if (!set.has(`${base}-${i}`)) return `${base}-${i}`
}

export async function saveEvent(_prev: FormState, form: FormData): Promise<FormState> {
  // Admins edit any event; organisers create events and edit only their own.
  const admin = await requireStaff()
  const parsed = parseEventForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }
  const { rounds: roundList, slug: wantedSlug, ...fields } = parsed.value

  const idRaw = str(form, 'id')
  const id = idRaw ? Number(idRaw) : undefined
  if (idRaw && !Number.isInteger(id)) return { error: 'That event no longer exists.' }

  if (uploadedImageKey(fields.image) && !(await headerImageExists(fields.image)))
    return { error: 'That uploaded image couldn’t be found — upload it again.' }

  // Remember the old header so a replaced upload can be removed after saving.
  const [previous] = id
    ? await db.select({ image: events.image, createdBy: events.createdBy }).from(events).where(eq(events.id, id)).limit(1)
    : []
  if (id && (!previous || !canManageEvent(admin, previous.createdBy))) return { error: 'That event no longer exists.' }

  const [ruleset] = await db.select({ id: rulesets.id }).from(rulesets).where(eq(rulesets.id, fields.rulesetId)).limit(1)
  if (!ruleset) return { error: 'That ruleset no longer exists — pick another.' }

  const slug = await uniqueSlug(wantedSlug, id)
  const roundValues = (r: RoundInput, i: number) => ({
    round: i + 1,
    name: r.name,
    venue: r.venue,
    date: r.date,
    laps: r.laps,
    status: r.completed ? 'completed' : 'scheduled',
  })

  let savedId: number
  if (id) {
    const ok = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(events)
        .set({ ...fields, slug, updatedAt: new Date() })
        .where(eq(events.id, id))
        .returning({ id: events.id })
      if (!row) return false
      // Rounds are updated in place (not replaced) so their results stay attached.
      const existing = new Set(
        (await tx.select({ id: rounds.id }).from(rounds).where(eq(rounds.eventId, id))).map((r) => r.id),
      )
      const kept = new Set<number>()
      for (const r of roundList) if (r.id !== null && existing.has(r.id) && !kept.has(r.id)) kept.add(r.id)
      const removed = [...existing].filter((rid) => !kept.has(rid))
      if (removed.length) await tx.delete(rounds).where(inArray(rounds.id, removed))
      // Park kept rounds on unique negative numbers so renumbering can't collide with (event, round).
      if (kept.size) await tx.update(rounds).set({ round: sql`-${rounds.id}` }).where(eq(rounds.eventId, id))
      const used = new Set<number>()
      for (const [i, r] of roundList.entries()) {
        if (r.id !== null && kept.has(r.id) && !used.has(r.id)) {
          used.add(r.id)
          await tx.update(rounds).set(roundValues(r, i)).where(eq(rounds.id, r.id))
        } else {
          await tx.insert(rounds).values({ eventId: id, ...roundValues(r, i) })
        }
      }
      return true
    })
    if (!ok) return { error: 'That event no longer exists.' }
    savedId = id
  } else {
    savedId = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(events)
        .values({ ...fields, slug, createdBy: admin.id })
        .returning({ id: events.id })
      await tx.insert(rounds).values(roundList.map((r, i) => ({ eventId: row.id, ...roundValues(r, i) })))
      return row.id
    })
  }

  if (previous && previous.image !== fields.image) await deleteHeaderImageIfUnused(previous.image)

  refreshPublic()
  redirect(`/admin?saved=${savedId}`)
}

export async function deleteEvent(form: FormData) {
  const user = await requireStaff()
  const id = Number(str(form, 'id'))
  if (Number.isInteger(id)) {
    const [row] = await db.select({ createdBy: events.createdBy }).from(events).where(eq(events.id, id)).limit(1)
    if (row && canManageEvent(user, row.createdBy)) {
      await purgeEventFiles(id)
      const [gone] = await db.delete(events).where(eq(events.id, id)).returning({ image: events.image })
      await deleteHeaderImageIfUnused(gone?.image)
    }
  }
  refreshPublic()
  redirect('/admin?deleted=1')
}

export async function createAccount(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin('/admin/users')
  const username = checkUsername(str(form, 'username'))
  if (username.error) return { error: username.error }
  const displayName = checkDisplayName(str(form, 'displayName'))
  if (displayName.error) return { error: displayName.error }
  const nationality = checkNationality(str(form, 'nationality'))
  if (nationality.error) return { error: nationality.error }
  const password = checkPassword(str(form, 'password'))
  if (password.error) return { error: password.error }
  const role = toRole(str(form, 'role'))

  const [created] = await db
    .insert(users)
    .values({
      username: username.value!,
      displayName: displayName.value!,
      nationality: nationality.value,
      passwordHash: await hashPassword(password.value!),
      role,
    })
    .onConflictDoNothing({ target: users.username })
    .returning({ id: users.id })
  if (!created) return { error: 'That username is taken — try another.' }

  revalidatePath('/admin/users')
  return { ok: `Created ${ROLE_LABEL[role].toLowerCase()} account @${username.value}.` }
}

export async function setRole(form: FormData) {
  const admin = await requireAdmin('/admin/users')
  const id = Number(str(form, 'id'))
  const role = toRole(str(form, 'role'))
  // Nobody can demote themselves (avoids locking the last admin out) or the owner account.
  if (!Number.isInteger(id) || id === admin.id) return
  await db
    .update(users)
    .set({ role })
    .where(and(eq(users.id, id), ne(users.username, OWNER_USERNAME)))
  revalidatePath('/admin/users')
}

/** Admins can correct another account's display name or nationality (e.g. an offensive name). */
export async function updateAccountDetails(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin('/admin/users')
  const id = Number(str(form, 'id'))
  const displayName = checkDisplayName(str(form, 'displayName'))
  if (displayName.error) return { error: displayName.error }
  const nationality = checkNationality(str(form, 'nationality'))
  if (nationality.error) return { error: nationality.error }
  // Your own details are edited on /account; the owner account is only edited by its owner.
  if (!Number.isInteger(id) || id === admin.id) return { error: 'You can’t edit this account here.' }

  const [row] = await db
    .update(users)
    .set({ displayName: displayName.value!, nationality: nationality.value })
    .where(and(eq(users.id, id), ne(users.username, OWNER_USERNAME)))
    .returning({ username: users.username })
  if (!row) return { error: 'You can’t edit this account here.' }
  refreshPublic()
  return { ok: `Saved @${row.username}.` }
}

export async function resetPassword(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin('/admin/users')
  const id = Number(str(form, 'id'))
  const password = checkPassword(str(form, 'password'))
  if (password.error) return { error: password.error }
  if (!Number.isInteger(id) || id === admin.id) return { error: 'You can’t reset this account here.' }

  const [row] = await db
    .update(users)
    .set({ passwordHash: await hashPassword(password.value!) })
    .where(and(eq(users.id, id), ne(users.username, OWNER_USERNAME)))
    .returning({ id: users.id, username: users.username })
  if (!row) return { error: 'You can’t reset this account here.' }
  await db.delete(sessions).where(eq(sessions.userId, row.id))
  return { ok: `New password set for @${row.username}. They’ve been signed out everywhere.` }
}
