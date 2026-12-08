// Shared by the upload/download widgets and the server, so keep it free of server imports.
import type { EventStatus } from './fixtures'
import type { EntryStatus } from './entry-rules'

/** Largest vehicle file accepted. BeamNG mods exported from Automation are usually well under this. */
export const VEHICLE_FILE_MAX_BYTES = 200 * 1024 * 1024
/**
 * Files travel in chunks of this size, one request each, so they stay under the platform's
 * per-request body limit. Changing it only affects new uploads (each file records its own chunk size).
 */
export const CHUNK_BYTES = 3 * 1024 * 1024
/** Uploads kept per entry; older revisions are deleted when a new one arrives. */
export const REVISIONS_KEPT = 5
export const FILE_NAME_MAX = 120

export type VehicleFileKind = 'car' | 'zip'
export const KIND_LABEL: Record<VehicleFileKind, string> = {
  car: 'Automation .car',
  zip: 'BeamNG .zip',
}
export const ACCEPT = '.car,.zip'

export type VehicleFileStatus = 'submitted' | 'approved' | 'changes' | 'rejected'
export const REVIEW_STATUSES: VehicleFileStatus[] = ['submitted', 'approved', 'changes', 'rejected']
export const toFileStatus = (raw: unknown): VehicleFileStatus =>
  REVIEW_STATUSES.includes(raw as VehicleFileStatus) ? (raw as VehicleFileStatus) : 'submitted'
export const FILE_STATUS_LABEL: Record<VehicleFileStatus, string> = {
  submitted: 'Awaiting check',
  approved: 'Car approved',
  changes: 'Changes requested',
  rejected: 'Car rejected',
}

/** A tidy file name (no folders or control characters) and its kind, or why it isn't accepted. */
export function checkFileName(raw: string): { name?: string; kind?: VehicleFileKind; error?: string } {
  const base = raw.split(/[\\/]/).pop() ?? ''
  // eslint-disable-next-line no-control-regex
  let name = base.replace(/[\u0000-\u001f\u007f"<>|*?:]/g, '').replace(/\s+/g, ' ').trim()
  const m = /\.(car|zip)$/i.exec(name)
  if (!m) return { error: 'Upload an Automation .car file or a BeamNG .zip file.' }
  const kind = m[1].toLowerCase() as VehicleFileKind
  if (name.length > FILE_NAME_MAX) name = name.slice(0, FILE_NAME_MAX - 4).trimEnd() + '.' + kind
  if (name.length <= 4) return { error: 'That file needs a name.' }
  return { name, kind }
}

export function checkFileSize(size: number): string | null {
  if (!Number.isInteger(size) || size <= 0) return 'That file is empty.'
  if (size > VEHICLE_FILE_MAX_BYTES) return `Vehicle files must be ${VEHICLE_FILE_MAX_BYTES / 1024 / 1024} MB or smaller.`
  return null
}

export const chunkCountFor = (size: number, chunk = CHUNK_BYTES) => Math.max(1, Math.ceil(size / chunk))
/** Expected length of chunk `n` of a file. */
export const chunkLength = (size: number, n: number, chunk = CHUNK_BYTES) => Math.min(chunk, size - n * chunk)

/**
 * Drivers can upload while their entry stands (pending or approved), the event isn't over and the
 * vehicle file deadline hasn't passed (the deadline day itself counts).
 */
export function uploadsOpen(
  e: { status: EventStatus; submissionDeadline: string },
  entryStatus: EntryStatus,
  today: string,
) {
  return entryStatus !== 'rejected' && e.status !== 'completed' && today <= e.submissionDeadline
}

export function fmtBytes(n: number) {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(n < 10 * 1024 ? 1 : 0)} KB`
  return `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`
}

/** What the upload/download widgets need about one file. */
export type VehicleFileView = {
  id: number
  fileName: string
  kind: VehicleFileKind
  sizeBytes: number
  chunkCount: number
  status: VehicleFileStatus
  reviewNote: string
  /** ISO timestamp. */
  uploadedAt: string
}
