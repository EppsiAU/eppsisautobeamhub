import { getCurrentUser } from '@/lib/auth'
import { downloadableFile, putChunk, readChunk, uploadFailure as fail } from '@/lib/vehicle-files'

type Params = { params: Promise<{ id: string; n: string }> }

/** Upload one part of a file (raw bytes). Only the driver who started the upload may send parts. */
export async function PUT(req: Request, { params }: Params) {
  const { id, n } = await params
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to upload vehicle files.' }, { status: 401 })
  try {
    await putChunk(user, Number(id), Number(n), new Uint8Array(await req.arrayBuffer()))
    return Response.json({ ok: true })
  } catch (err) {
    return fail(err)
  }
}

/** Download one part of a file. The browser joins the parts back together (see VehicleFileDownload). */
export async function GET(_req: Request, { params }: Params) {
  const { id, n } = await params
  const file = await downloadableFile(await getCurrentUser(), Number(id))
  const part = Number(n)
  if (!file || !Number.isInteger(part) || part < 0 || part >= file.chunkCount) return new Response('Not found', { status: 404 })
  const data = await readChunk(file, part)
  if (!data) return new Response('Not found', { status: 404 })
  return new Response(data, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  })
}
