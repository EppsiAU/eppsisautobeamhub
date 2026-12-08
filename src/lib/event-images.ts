// Server-only storage for admin-uploaded event header images (Netlify Blobs).
import { randomUUID } from 'node:crypto'
import { getStore } from '@netlify/blobs'
import { eq } from 'drizzle-orm'
import { db } from '../../db'
import { events } from '../../db/schema'
import { UPLOADED_IMAGE_PREFIX, uploadedImageKey } from './event-rules'

const PROD_STORE = 'event-headers'
// Deploy previews and local dev write to their own store, so deleting an event on a preview
// (whose database branch is a copy of production) can never remove a production image.
const PREVIEW_STORE = 'event-headers-preview'

// Inlined at build time from Netlify's CONTEXT (see next.config.ts).
const isProduction = () => process.env.AB_DEPLOY_CONTEXT === 'production'

const store = (name: string) => getStore({ name, consistency: 'strong' })
const ownStore = () => store(isProduction() ? PROD_STORE : PREVIEW_STORE)
/** Stores to read from, in order: previews can still show images that were uploaded in production. */
const readStores = () => (isProduction() ? [store(PROD_STORE)] : [store(PREVIEW_STORE), store(PROD_STORE)])

export const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', avif: 'image/avif' } as const
type Ext = keyof typeof CONTENT_TYPES

/** Identify the image format from its first bytes rather than trusting the browser-supplied type. */
export function sniffImage(b: Uint8Array): Ext | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to))
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg'
  if (b[0] === 0x89 && ascii(1, 4) === 'PNG') return 'png'
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return 'webp'
  if (ascii(4, 8) === 'ftyp' && ['avif', 'avis'].includes(ascii(8, 12))) return 'avif'
  return null
}

/** Store image bytes and return the public path to use as an event's `image`. */
export async function saveHeaderImage(bytes: Uint8Array, ext: Ext) {
  const key = `${randomUUID()}.${ext}`
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  await ownStore().set(key, copy.buffer)
  return `${UPLOADED_IMAGE_PREFIX}${key}`
}

export async function readHeaderImage(key: string) {
  for (const s of readStores()) {
    const data = await s.get(key, { type: 'stream' })
    if (data) return data
  }
  return null
}

export async function headerImageExists(src: string) {
  const key = uploadedImageKey(src)
  if (!key) return false
  for (const s of readStores()) if (await s.getMetadata(key)) return true
  return false
}

/**
 * Remove an uploaded image once no event uses it any more. Built-in images are ignored, and
 * only this context's own store is touched. Best-effort: a failure just leaves an orphaned file.
 */
export async function deleteHeaderImageIfUnused(src: string | null | undefined) {
  const key = src ? uploadedImageKey(src) : null
  if (!key) return
  try {
    const [inUse] = await db.select({ id: events.id }).from(events).where(eq(events.image, src!)).limit(1)
    if (!inUse) await ownStore().delete(key)
  } catch (err) {
    console.error('Could not delete header image', key, err)
  }
}
