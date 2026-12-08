'use client'

import { useRef, useState } from 'react'
import clsx from 'clsx'
import { ImageUp, LoaderCircle } from 'lucide-react'
import { cdn } from '@/lib/img'
import { EVENT_IMAGES, IMAGE_MAX_BYTES, IMAGE_MAX_EDGE, IMAGE_TYPES, isPresetImage } from '@/lib/event-rules'
import { labelCls } from './fields'

/** Shrink photos that are too big to upload (or needlessly huge) to a JPEG within IMAGE_MAX_EDGE. */
async function prepare(file: File): Promise<Blob> {
  let bmp: ImageBitmap
  try {
    bmp = await createImageBitmap(file)
  } catch {
    return file // Let the server reject anything the browser can't decode.
  }
  const scale = Math.min(1, IMAGE_MAX_EDGE / Math.max(bmp.width, bmp.height))
  if (scale === 1 && file.size <= IMAGE_MAX_BYTES) return file
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bmp.width * scale)
  canvas.height = Math.round(bmp.height * scale)
  canvas.getContext('2d')!.drawImage(bmp, 0, 0, canvas.width, canvas.height)
  for (const q of [0.88, 0.78, 0.65]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', q))
    if (blob && blob.size <= IMAGE_MAX_BYTES) return blob
  }
  return file
}

export function HeaderImagePicker({ initial }: { initial: string }) {
  const [image, setImage] = useState(initial)
  // The most recent custom upload stays selectable even after picking a preset.
  const [custom, setCustom] = useState(isPresetImage(initial) ? null : initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  const input = useRef<HTMLInputElement>(null)

  const upload = async (file: File | undefined) => {
    if (!file) return
    setError(undefined)
    setBusy(true)
    try {
      const fd = new FormData()
      fd.append('image', await prepare(file), file.name)
      const res = await fetch('/api/admin/event-image', { method: 'POST', body: fd })
      const data: { src?: string; error?: string } = await res.json().catch(() => ({}))
      if (!res.ok || !data.src) throw new Error(data.error ?? 'The upload failed — try again.')
      setCustom(data.src)
      setImage(data.src)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The upload failed — try again.')
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ''
    }
  }

  const tiles = [...EVENT_IMAGES.map((i) => ({ src: i.src as string, label: i.label as string })), ...(custom ? [{ src: custom, label: 'Your upload' }] : [])]

  return (
    <div>
      <span className={labelCls}>Header image</span>
      <input type="hidden" name="image" value={image} />
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((img) => (
          <button
            type="button"
            key={img.src}
            onClick={() => setImage(img.src)}
            aria-pressed={image === img.src}
            className={clsx(
              'relative overflow-hidden border-2 text-left transition-colors',
              image === img.src ? 'border-signal' : 'border-line hover:border-dust/60',
            )}
          >
            <img src={cdn(img.src, 320, 160)} alt="" className="aspect-[2/1] w-full bg-garage object-cover" loading="lazy" />
            <span className="block bg-ink px-2 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust">{img.label}</span>
          </button>
        ))}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={busy}
          className="flex aspect-[2/1] min-h-full flex-col items-center justify-center gap-2 border-2 border-dashed border-line text-sm text-dust transition-colors hover:border-signal hover:text-paper disabled:cursor-wait"
        >
          {busy ? <LoaderCircle className="size-5 animate-spin" /> : <ImageUp className="size-5" />}
          {busy ? 'Uploading…' : custom ? 'Upload another' : 'Upload your own'}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept={IMAGE_TYPES.join(',')}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => upload(e.target.files?.[0])}
      />
      {error ? (
        <p role="alert" className="mt-2 text-sm text-red">{error}</p>
      ) : (
        <span className="mt-1.5 block text-xs text-smoke">
          JPEG, PNG, WebP or AVIF. Wide images (around 2:1) work best; large photos are resized before upload.
        </span>
      )}
    </div>
  )
}
