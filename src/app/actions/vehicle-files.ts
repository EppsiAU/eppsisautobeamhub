'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, ne } from 'drizzle-orm'
import { db } from '../../../db'
import { eventEntries, events, vehicleFiles } from '../../../db/schema'
import { getCurrentUser, requireEventManager, requireUser } from '@/lib/auth'
import { canManageEvent } from '@/lib/account-rules'
import { toEntryStatus } from '@/lib/entry-rules'
import type { EventStatus } from '@/lib/fixtures'
import { today } from '@/lib/format'
import { REVIEW_NOTE_MAX } from '@/lib/entry-rules'
import { toFileStatus, uploadsOpen } from '@/lib/vehicle-file-rules'
import { deleteFile } from '@/lib/vehicle-files'

const str = (form: FormData, key: string) => {
  const v = form.get(key)
  return typeof v === 'string' ? v : ''
}
const fileId = (form: FormData) => {
  const n = Number(str(form, 'fileId'))
  return Number.isInteger(n) && n > 0 ? n : null
}

/** Organiser check of a vehicle file: approve, request changes or reject (with a note), or reset. */
export async function reviewVehicleFile(form: FormData) {
  const id = fileId(form)
  if (!id) return
  const [file] = await db.select({ eventId: vehicleFiles.eventId }).from(vehicleFiles).where(eq(vehicleFiles.id, id)).limit(1)
  if (!file) return
  await requireEventManager(file.eventId)
  const status = toFileStatus(str(form, 'status'))
  const note = str(form, 'note').trim().slice(0, REVIEW_NOTE_MAX)
  await db
    .update(vehicleFiles)
    .set({ status, reviewNote: status === 'approved' ? '' : note, reviewedAt: status === 'submitted' ? null : new Date() })
    .where(and(eq(vehicleFiles.id, id), ne(vehicleFiles.status, 'uploading')))
  revalidatePath('/', 'layout')
}

/**
 * Delete a vehicle file. Drivers can delete their own while uploads are open (except an approved
 * file); the event's managers can delete any.
 */
export async function deleteVehicleFile(form: FormData) {
  const id = fileId(form)
  const user = await requireUser('/my-entries')
  if (!id) return
  const [row] = await db
    .select({
      userId: vehicleFiles.userId,
      status: vehicleFiles.status,
      entryStatus: eventEntries.status,
      eventStatus: events.status,
      submissionDeadline: events.submissionDeadline,
      createdBy: events.createdBy,
    })
    .from(vehicleFiles)
    .innerJoin(eventEntries, eq(vehicleFiles.entryId, eventEntries.id))
    .innerJoin(events, eq(vehicleFiles.eventId, events.id))
    .where(eq(vehicleFiles.id, id))
    .limit(1)
  if (!row) return
  const viewer = await getCurrentUser()
  const manager = canManageEvent(viewer, row.createdBy)
  const ownerMayDelete =
    row.userId === user.id &&
    row.status !== 'approved' &&
    uploadsOpen(
      { status: row.eventStatus as EventStatus, submissionDeadline: row.submissionDeadline },
      toEntryStatus(row.entryStatus),
      today(),
    )
  if (!manager && !ownerMayDelete) return
  await deleteFile(id)
  revalidatePath('/', 'layout')
}
