import { CONTENT_TYPES, readHeaderImage } from '@/lib/event-images'
import { uploadedImageKey, UPLOADED_IMAGE_PREFIX } from '@/lib/event-rules'

// Serves admin-uploaded event header images from Netlify Blobs. Pages request them through the
// Image CDN (see cdn() in src/lib/img.ts), which resizes and caches the result.
export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key: raw } = await params
  const key = uploadedImageKey(UPLOADED_IMAGE_PREFIX + raw)
  if (!key) return new Response('Not found', { status: 404 })
  const data = await readHeaderImage(key)
  if (!data) return new Response('Not found', { status: 404 })
  const ext = key.split('.').pop() as keyof typeof CONTENT_TYPES
  return new Response(data, {
    headers: {
      'Content-Type': CONTENT_TYPES[ext],
      // Keys are random and never reused, so the bytes behind a URL never change.
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
