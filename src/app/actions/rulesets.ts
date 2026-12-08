'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { count, eq } from 'drizzle-orm'
import { db } from '../../../db'
import { events, rulesets } from '../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { today } from '@/lib/format'
import { parseRulesetForm } from '@/lib/ruleset-rules'
import type { FormState } from './admin'

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}

/**
 * Create a ruleset, or edit one. Changing the version label publishes a new version:
 * the change note is added to the top of its history. Keeping the version edits it in place.
 */
export async function saveRuleset(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin('/admin/rulesets')
  const parsed = parseRulesetForm(
    (k) => str(form, k),
    (k) => form.getAll(k).filter((v): v is string => typeof v === 'string'),
  )
  if (!parsed.value) return { error: parsed.error }
  const { id: newId, note, ...fields } = parsed.value
  const editingId = str(form, 'originalId')

  if (editingId) {
    const [current] = await db
      .select({ version: rulesets.version, history: rulesets.history })
      .from(rulesets)
      .where(eq(rulesets.id, editingId))
      .limit(1)
    if (!current) return { error: 'That ruleset no longer exists.' }

    let history = current.history
    if (fields.version !== current.version) {
      if (!note) return { error: `Add a change note explaining what’s new in ${fields.version}.` }
      if (history.some((h) => h.version.toLowerCase() === fields.version.toLowerCase()))
        return { error: `${fields.version} is already in the version history — pick a new label.` }
      history = [{ version: fields.version, date: today(), note }, ...history]
    } else if (note) {
      // Same version: the note corrects the current entry.
      history = history.length
        ? [{ ...history[0], note }, ...history.slice(1)]
        : [{ version: fields.version, date: today(), note }]
    }

    await db
      .update(rulesets)
      .set({ ...fields, history, updatedAt: new Date() })
      .where(eq(rulesets.id, editingId))
    revalidatePath('/', 'layout')
    redirect(`/admin/rulesets?saved=${encodeURIComponent(editingId)}`)
  }

  const [created] = await db
    .insert(rulesets)
    .values({ id: newId, ...fields, history: [{ version: fields.version, date: today(), note: note || 'Initial publication.' }] })
    .onConflictDoNothing({ target: rulesets.id })
    .returning({ id: rulesets.id })
  if (!created) return { error: `A ruleset with the ID “${newId}” already exists — choose another ID.` }

  revalidatePath('/', 'layout')
  redirect(`/admin/rulesets?saved=${encodeURIComponent(created.id)}`)
}

/** Rulesets still used by an event can't be deleted. */
export async function deleteRuleset(_prev: FormState, form: FormData): Promise<FormState> {
  await requireAdmin('/admin/rulesets')
  const id = str(form, 'id')
  const [{ n }] = await db.select({ n: count() }).from(events).where(eq(events.rulesetId, id))
  if (n > 0)
    return { error: `${n} event${n === 1 ? ' uses' : 's use'} this ruleset. Move ${n === 1 ? 'it' : 'them'} to another ruleset first.` }
  await db.delete(rulesets).where(eq(rulesets.id, id))
  revalidatePath('/', 'layout')
  redirect('/admin/rulesets?deleted=1')
}
