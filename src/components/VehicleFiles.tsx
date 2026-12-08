'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FileUp, LoaderCircle, Trash2, Upload } from 'lucide-react'
import { deleteVehicleFile } from '@/app/actions/vehicle-files'
import {
  ACCEPT,
  checkFileName,
  checkFileSize,
  fmtBytes,
  KIND_LABEL,
  VEHICLE_FILE_MAX_BYTES,
  type VehicleFileView,
} from '@/lib/vehicle-file-rules'
import { ConfirmButton } from './ConfirmButton'
import { VehicleFileDownload } from './VehicleFileDownload'
import { VehicleFileStatusBadge } from './VehicleFileStatusBadge'

const fmtUploaded = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' UTC'

async function errorOf(res: Response) {
  try {
    return ((await res.json()) as { error?: string }).error ?? 'The upload failed — try again.'
  } catch {
    return res.status === 413 ? 'That part of the file was too large to send.' : 'The upload failed — try again.'
  }
}

/** Send a file to the server in parts, reporting progress from 0 to 1. */
async function uploadFile(entryId: number, file: File, onProgress: (p: number) => void) {
  const start = await fetch('/api/vehicle-files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ entryId, fileName: file.name, size: file.size }),
  })
  if (!start.ok) throw new Error(await errorOf(start))
  const { id, chunkSize, chunkCount } = (await start.json()) as { id: number; chunkSize: number; chunkCount: number }
  for (let n = 0; n < chunkCount; n++) {
    const body = file.slice(n * chunkSize, Math.min(file.size, (n + 1) * chunkSize))
    let res: Response | null = null
    // One retry per part smooths over a dropped connection.
    for (let attempt = 0; attempt < 2 && !res?.ok; attempt++) {
      res = await fetch(`/api/vehicle-files/${id}/chunks/${n}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/octet-stream' },
        body,
      }).catch(() => null)
      if (res && res.status < 500 && !res.ok) break
    }
    if (!res) throw new Error('The connection dropped — try the upload again.')
    if (!res.ok) throw new Error(await errorOf(res))
    onProgress((n + 1) / chunkCount)
  }
  const done = await fetch(`/api/vehicle-files/${id}/complete`, { method: 'POST' })
  if (!done.ok) throw new Error(await errorOf(done))
}

/**
 * A driver's vehicle files for one entry: the current file and its check status, an uploader while
 * the deadline hasn't passed, and earlier revisions. All rules are re-checked on the server.
 */
export function VehicleFiles({
  entryId,
  files,
  canUpload,
  deadline,
}: {
  entryId: number
  files: VehicleFileView[]
  canUpload: boolean
  /** Formatted vehicle file deadline. */
  deadline: string
}) {
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [current, ...older] = files

  async function onPick(file: File | undefined) {
    if (input.current) input.current.value = ''
    if (!file) return
    setError('')
    setOk('')
    const nameCheck = checkFileName(file.name)
    const sizeError = checkFileSize(file.size)
    if (nameCheck.error || sizeError) return setError(nameCheck.error ?? sizeError!)
    setProgress(0)
    try {
      await uploadFile(entryId, file, setProgress)
      setOk(`${nameCheck.name} uploaded. The organisers will check it.`)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The upload failed — try again.')
    } finally {
      setProgress(null)
    }
  }

  const deletable = (f: VehicleFileView) => canUpload && f.status !== 'approved'

  return (
    <div className="mt-4 border-t border-line-soft pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dust">Vehicle file</p>
        {current && <VehicleFileStatusBadge status={current.status} />}
      </div>

      {current ? (
        <div className="mt-3">
          <p className="break-all text-sm text-paper">{current.fileName}</p>
          <p className="mt-1 font-mono text-[11px] text-smoke">
            {KIND_LABEL[current.kind]} · {fmtBytes(current.sizeBytes)} · {fmtUploaded(current.uploadedAt)}
          </p>
          {current.reviewNote && (
            <p className="mt-2 border-l-2 border-signal/60 pl-3 text-sm text-dust">
              <span className="text-smoke">From the organisers: </span>
              {current.reviewNote}
            </p>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <VehicleFileDownload file={current} />
            {deletable(current) && <DeleteFile file={current} />}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-xs text-dust">
          {canUpload
            ? `Upload your car as an Automation .car file or an exported BeamNG .zip by ${deadline}.`
            : 'No vehicle file was uploaded.'}
        </p>
      )}

      {canUpload && (
        <div className="mt-3">
          <input
            ref={input}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            id={`vehicle-file-${entryId}`}
            onChange={(e) => onPick(e.currentTarget.files?.[0])}
            disabled={progress !== null}
          />
          <label
            htmlFor={`vehicle-file-${entryId}`}
            className={
              progress !== null
                ? 'flex w-full cursor-wait items-center justify-center gap-2 border border-signal/60 px-3 py-2.5 text-sm text-signal'
                : 'flex w-full cursor-pointer items-center justify-center gap-2 border border-dashed border-dust/50 px-3 py-2.5 text-sm text-paper transition-colors hover:border-signal hover:text-signal'
            }
          >
            {progress !== null ? (
              <>
                <LoaderCircle className="size-4 animate-spin" /> Uploading… {Math.round(progress * 100)}%
              </>
            ) : current ? (
              <>
                <FileUp className="size-4" /> Upload a new version
              </>
            ) : (
              <>
                <Upload className="size-4" /> Upload .car or .zip
              </>
            )}
          </label>
          {progress !== null && (
            <div className="mt-2 h-1 bg-line">
              <div className="h-full bg-signal transition-[width]" style={{ width: `${Math.round(progress * 100)}%` }} />
            </div>
          )}
          <p className="mt-1.5 text-[11px] text-smoke">
            Up to {VEHICLE_FILE_MAX_BYTES / 1024 / 1024} MB · due {deadline}
          </p>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-2 border-l-[3px] border-red bg-red/10 px-3 py-2 text-sm text-paper">
          {error}
        </p>
      )}
      {ok && (
        <p role="status" className="mt-2 border-l-[3px] border-green bg-green/10 px-3 py-2 text-sm text-paper">
          {ok}
        </p>
      )}

      {older.length > 0 && (
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer font-mono text-[11px] uppercase tracking-widest text-smoke hover:text-paper">
            Earlier versions · {older.length}
          </summary>
          <ul className="mt-2 space-y-2">
            {older.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center justify-between gap-2 border-l border-line pl-3">
                <span className="min-w-0">
                  <span className="block break-all text-dust">{f.fileName}</span>
                  <span className="font-mono text-[10px] text-smoke">
                    {fmtBytes(f.sizeBytes)} · {fmtUploaded(f.uploadedAt)}
                  </span>
                </span>
                <span className="flex gap-1.5">
                  <VehicleFileDownload file={f} label="Get" />
                  {deletable(f) && <DeleteFile file={f} />}
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  )
}

function DeleteFile({ file }: { file: VehicleFileView }) {
  return (
    <form action={deleteVehicleFile}>
      <input type="hidden" name="fileId" value={file.id} />
      <ConfirmButton
        message={`Delete ${file.fileName}?`}
        className="flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-red hover:text-red"
      >
        <Trash2 className="size-3.5" /> Delete
      </ConfirmButton>
    </form>
  )
}
