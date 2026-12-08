'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { eq } from 'drizzle-orm'
import { db } from '../../../db'
import { announcements, events } from '../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { parseAnnouncementForm } from '@/lib/announcement-rules'
import type { FormState } from './admin'

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}
const idOf = (form: FormData) => {
  const n = Number(str(form, 'id'))
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Admins only: publish a new announcement or edit an existing one. */
export async function saveAnnouncement(_prev: FormState, form: FormData): Promise<FormState> {
  const admin = await requireAdmin('/admin/announcements')
  const parsed = parseAnnouncementForm((k) => str(form, k))
  if (!parsed.value) return { error: parsed.error }
  const value = parsed.value

  if (value.eventId !== null) {
    const [e] = await db.select({ id: events.id }).from(events).where(eq(events.id, value.eventId)).limit(1)
    if (!e) return { error: 'That event no longer exists — choose another or none.' }
  }

  const id = idOf(form)
  if (str(form, 'id') && !id) return { error: 'That announcement no longer exists.' }
  if (id) {
    const [row] = await db
      .update(announcements)
      .set({ ...value, updatedAt: new Date() })
      .where(eq(announcements.id, id))
      .returning({ id: announcements.id })
    if (!row) return { error: 'That announcement no longer exists.' }
  } else {
    await db.insert(announcements).values({ ...value, authorId: admin.id })
  }
  revalidatePath('/', 'layout')
  redirect(`/admin/announcements?saved=${id ? 'edited' : 'new'}`)
}

export async function deleteAnnouncement(form: FormData) {
  await requireAdmin('/admin/announcements')
  const id = idOf(form)
  if (id) await db.delete(announcements).where(eq(announcements.id, id))
  revalidatePath('/', 'layout')
  redirect('/admin/announcements?deleted=1')
}

/** Pin or unpin from the list without opening the editor. */
export async function setAnnouncementPinned(form: FormData) {
  await requireAdmin('/admin/announcements')
  const id = idOf(form)
  if (id) await db.update(announcements).set({ pinned: str(form, 'pinned') === 'true' }).where(eq(announcements.id, id))
  revalidatePath('/', 'layout')
}
