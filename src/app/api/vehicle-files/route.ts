import { getCurrentUser } from '@/lib/auth'
import { startUpload, uploadFailure as fail } from '@/lib/vehicle-files'

/** Start uploading a vehicle file for one of the signed-in driver's entries. Body: { entryId, fileName, size }. */
export async function POST(req: Request) {
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to upload vehicle files.' }, { status: 401 })
  let body: { entryId?: unknown; fileName?: unknown; size?: unknown }
  try {
    body = await req.json()
  } catch {
    return Response.json({ error: 'The upload couldn’t be read — try again.' }, { status: 400 })
  }
  try {
    return Response.json(await startUpload(user, { entryId: body.entryId, fileName: body.fileName, size: body.size }))
  } catch (err) {
    return fail(err)
  }
}
