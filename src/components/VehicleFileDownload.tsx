'use client'

import { useState } from 'react'
import { Download, LoaderCircle } from 'lucide-react'
import clsx from 'clsx'
import type { VehicleFileView } from '@/lib/vehicle-file-rules'

/**
 * Downloads a stored vehicle file. Files are kept in parts, so the browser fetches each part and
 * joins them back into the original file before saving it.
 */
export function VehicleFileDownload({
  file,
  className,
  label = 'Download',
}: {
  file: Pick<VehicleFileView, 'id' | 'fileName' | 'chunkCount'>
  className?: string
  label?: string
}) {
  const [progress, setProgress] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function download() {
    setError('')
    setProgress(0)
    try {
      const parts: ArrayBuffer[] = []
      for (let n = 0; n < file.chunkCount; n++) {
        const res = await fetch(`/api/vehicle-files/${file.id}/chunks/${n}`, { cache: 'no-store' })
        if (!res.ok) throw new Error(res.status === 404 ? 'File not found.' : 'Download failed.')
        parts.push(await res.arrayBuffer())
        setProgress((n + 1) / file.chunkCount)
      }
      const url = URL.createObjectURL(new Blob(parts, { type: 'application/octet-stream' }))
      const a = document.createElement('a')
      a.href = url
      a.download = file.fileName
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.')
    } finally {
      setProgress(null)
    }
  }

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={download}
        disabled={progress !== null}
        title={`Download ${file.fileName}`}
        className={clsx(
          'flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper disabled:cursor-wait',
          className,
        )}
      >
        {progress !== null ? <LoaderCircle className="size-3.5 animate-spin" /> : <Download className="size-3.5" />}
        {progress !== null && file.chunkCount > 1 ? `${Math.round(progress * 100)}%` : label}
      </button>
      {error && <span role="alert" className="text-xs text-red">{error}</span>}
    </span>
  )
}
