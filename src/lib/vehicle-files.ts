// Server-only storage for vehicle files (Automation .car / BeamNG .zip) uploaded for event entries.
// Metadata lives in the vehicle_files table; the bytes live in Netlify Blobs as chunks `<blobKey>/<n>`.
import { randomUUID } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import { and, desc, eq, inArray, ne, notInArray } from 'drizzle-orm'
import { db } from '../../db'
import { eventEntries, events, vehicleFiles, type VehicleFileRow } from '../../db/schema'
import type { SessionUser } from './auth'
import { canManageEvent } from './account-rules'
import { toEntryStatus } from './entry-rules'
import type { EventStatus } from './fixtures'
import { today } from './format'
import {
  checkFileName,
  checkFileSize,
  chunkCountFor,
  chunkLength,
  CHUNK_BYTES,
  REVISIONS_KEPT,
  toFileStatus,
  uploadsOpen,
  type VehicleFileKind,
  type VehicleFileView,
} from './vehicle-file-rules'

const PROD_STORE = 'vehicle-files'
// Previews and local dev write to their own store, so removing an entry on a preview (whose database
// branch is a copy of production) can never delete a production file.
const PREVIEW_STORE = 'vehicle-files-preview'

const isProduction = () => process.env.AB_DEPLOY_CONTEXT === 'production'
const store = (name: string) => getStore({ name, consistency: 'strong' })
const ownStore = () => store(isProduction() ? PROD_STORE : PREVIEW_STORE)
const readStores = () => (isProduction() ? [store(PROD_STORE)] : [store(PREVIEW_STORE), store(PROD_STORE)])

const chunkKey = (blobKey: string, n: number) => `${blobKey}/${n}`

export class UploadError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}

/** JSON error response for the upload routes. */
export function uploadFailure(err: unknown) {
  if (err instanceof UploadError) return Response.json({ error: err.message }, { status: err.status })
  console.error('Vehicle file upload failed', err)
  return Response.json({ error: 'The upload couldn’t be saved — try again.' }, { status: 500 })
}

export const toView = (r: VehicleFileRow): VehicleFileView => ({
  id: r.id,
  fileName: r.fileName,
  kind: r.kind as VehicleFileKind,
  sizeBytes: r.sizeBytes,
  chunkCount: r.chunkCount,
  status: toFileStatus(r.status),
  reviewNote: r.reviewNote,
  uploadedAt: r.createdAt.toISOString(),
})

/** Finished uploads for these entries, newest first, grouped by entry id. */
export async function filesForEntries(entryIds: number[]) {
  const map = new Map<number, VehicleFileView[]>()
  if (!entryIds.length) return map
  const rows = await db
    .select()
    .from(vehicleFiles)
    .where(and(inArray(vehicleFiles.entryId, entryIds), ne(vehicleFiles.status, 'uploading')))
    .orderBy(desc(vehicleFiles.createdAt), desc(vehicleFiles.id))
  for (const r of rows) {
    const list = map.get(r.entryId) ?? []
    list.push(toView(r))
    map.set(r.entryId, list)
  }
  return map
}

/** Delete the stored bytes of these files. Best-effort: a failure only leaves orphaned chunks. */
async function deleteChunks(rows: Pick<VehicleFileRow, 'blobKey' | 'chunkCount'>[]) {
  const s = ownStore()
  await Promise.all(
    rows.flatMap((r) =>
      Array.from({ length: r.chunkCount }, (_, n) =>
        s.delete(chunkKey(r.blobKey, n)).catch((err) => console.error('Could not delete vehicle file chunk', r.blobKey, n, err)),
      ),
    ),
  )
}

const chunkFields = { id: vehicleFiles.id, blobKey: vehicleFiles.blobKey, chunkCount: vehicleFiles.chunkCount }

/** Remove every file for an entry (call before the entry itself is deleted). */
export async function purgeEntryFiles(entryId: number) {
  const rows = await db.delete(vehicleFiles).where(eq(vehicleFiles.entryId, entryId)).returning(chunkFields)
  await deleteChunks(rows)
}

/** Remove every file for an event (call before the event itself is deleted). */
export async function purgeEventFiles(eventId: number) {
  const rows = await db.delete(vehicleFiles).where(eq(vehicleFiles.eventId, eventId)).returning(chunkFields)
  await deleteChunks(rows)
}

export async function deleteFile(id: number) {
  const rows = await db.delete(vehicleFiles).where(eq(vehicleFiles.id, id)).returning(chunkFields)
  await deleteChunks(rows)
}

/** The entry a driver is uploading for, with its event, if it's theirs. */
async function ownEntry(entryId: number, userId: number) {
  const [row] = await db
    .select({
      id: eventEntries.id,
      eventId: eventEntries.eventId,
      status: eventEntries.status,
      eventStatus: events.status,
      submissionDeadline: events.submissionDeadline,
    })
    .from(eventEntries)
    .innerJoin(events, eq(eventEntries.eventId, events.id))
    .where(and(eq(eventEntries.id, entryId), eq(eventEntries.userId, userId)))
    .limit(1)
  return row
}

async function assertUploadsOpen(entryId: number, userId: number) {
  const entry = await ownEntry(entryId, userId)
  if (!entry) throw new UploadError('That entry no longer exists.', 404)
  const open = uploadsOpen(
    { status: entry.eventStatus as EventStatus, submissionDeadline: entry.submissionDeadline },
    toEntryStatus(entry.status),
    today(),
  )
  if (!open)
    throw new UploadError(
      toEntryStatus(entry.status) === 'rejected'
        ? 'This entry wasn’t accepted, so vehicle files can’t be uploaded.'
        : 'The vehicle file deadline for this event has passed. Contact the organisers.',
      403,
    )
  return entry
}

/** Start an upload: validates the file and returns the new file's id and how to split it. */
export async function startUpload(user: SessionUser, input: { entryId: unknown; fileName: unknown; size: unknown }) {
  const entryId = Number(input.entryId)
  if (!Number.isInteger(entryId) || entryId <= 0) throw new UploadError('That entry no longer exists.', 404)
  const checked = checkFileName(typeof input.fileName === 'string' ? input.fileName : '')
  if (checked.error) throw new UploadError(checked.error)
  const size = Number(input.size)
  const sizeError = checkFileSize(size)
  if (sizeError) throw new UploadError(sizeError)
  const entry = await assertUploadsOpen(entryId, user.id)

  // Only one upload in flight per entry: drop any that were abandoned part-way.
  const stale = await db
    .delete(vehicleFiles)
    .where(and(eq(vehicleFiles.entryId, entryId), eq(vehicleFiles.status, 'uploading')))
    .returning(chunkFields)
  await deleteChunks(stale)

  const chunkCount = chunkCountFor(size)
  const [row] = await db
    .insert(vehicleFiles)
    .values({
      entryId,
      eventId: entry.eventId,
      userId: user.id,
      fileName: checked.name!,
      kind: checked.kind!,
      sizeBytes: size,
      chunkSize: CHUNK_BYTES,
      chunkCount,
      blobKey: randomUUID(),
    })
    .returning({ id: vehicleFiles.id })
  return { id: row.id, chunkSize: CHUNK_BYTES, chunkCount }
}

async function uploadingFile(id: number, userId: number) {
  if (!Number.isInteger(id) || id <= 0) throw new UploadError('That upload no longer exists.', 404)
  const [row] = await db
    .select()
    .from(vehicleFiles)
    .where(and(eq(vehicleFiles.id, id), eq(vehicleFiles.userId, userId), eq(vehicleFiles.status, 'uploading')))
    .limit(1)
  if (!row) throw new UploadError('That upload no longer exists — start it again.', 404)
  return row
}

const isZip = (b: Uint8Array) => b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04

/** Store one chunk of an upload in progress. */
export async function putChunk(user: SessionUser, id: number, n: number, bytes: Uint8Array) {
  const row = await uploadingFile(id, user.id)
  if (!Number.isInteger(n) || n < 0 || n >= row.chunkCount) throw new UploadError('Unexpected file part.')
  if (bytes.byteLength !== chunkLength(row.sizeBytes, n, row.chunkSize))
    throw new UploadError('A part of the file arrived incomplete — try the upload again.')
  if (n === 0 && row.kind === 'zip' && !isZip(bytes))
    throw new UploadError('That file isn’t a valid .zip archive. Export the car for BeamNG from Automation and upload the .zip.')
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  await ownStore().set(chunkKey(row.blobKey, n), copy.buffer)
}

/** Finish an upload once every chunk is stored; older revisions beyond REVISIONS_KEPT are deleted. */
export async function completeUpload(user: SessionUser, id: number) {
  const row = await uploadingFile(id, user.id)
  await assertUploadsOpen(row.entryId, user.id)
  const s = ownStore()
  const present = await Promise.all(Array.from({ length: row.chunkCount }, (_, n) => s.getMetadata(chunkKey(row.blobKey, n))))
  if (present.some((p) => !p)) throw new UploadError('Part of the file is missing — try the upload again.')

  await db.update(vehicleFiles).set({ status: 'submitted', createdAt: new Date() }).where(eq(vehicleFiles.id, id))

  const keep = await db
    .select({ id: vehicleFiles.id })
    .from(vehicleFiles)
    .where(and(eq(vehicleFiles.entryId, row.entryId), ne(vehicleFiles.status, 'uploading')))
    .orderBy(desc(vehicleFiles.createdAt), desc(vehicleFiles.id))
    .limit(REVISIONS_KEPT)
  const old = await db
    .delete(vehicleFiles)
    .where(
      and(
        eq(vehicleFiles.entryId, row.entryId),
        ne(vehicleFiles.status, 'uploading'),
        notInArray(
          vehicleFiles.id,
          keep.map((k) => k.id),
        ),
      ),
    )
    .returning(chunkFields)
  await deleteChunks(old)
}

/** A finished file the viewer may download: the driver who uploaded it, or the event's managers. */
export async function downloadableFile(user: SessionUser | null, id: number) {
  if (!user || !Number.isInteger(id) || id <= 0) return null
  const [row] = await db
    .select({ file: vehicleFiles, createdBy: events.createdBy })
    .from(vehicleFiles)
    .innerJoin(events, eq(vehicleFiles.eventId, events.id))
    .where(and(eq(vehicleFiles.id, id), ne(vehicleFiles.status, 'uploading')))
    .limit(1)
  if (!row) return null
  return row.file.userId === user.id || canManageEvent(user, row.createdBy) ? row.file : null
}

export async function readChunk(file: VehicleFileRow, n: number) {
  for (const s of readStores()) {
    const data = await s.get(chunkKey(file.blobKey, n), { type: 'arrayBuffer' })
    if (data) return data
  }
  return null
}
