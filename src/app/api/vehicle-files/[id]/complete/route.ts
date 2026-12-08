import { revalidatePath } from 'next/cache'
import { getCurrentUser } from '@/lib/auth'
import { completeUpload, uploadFailure as fail } from '@/lib/vehicle-files'

/** Finish an upload once every part has been sent. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await getCurrentUser()
  if (!user) return Response.json({ error: 'Sign in to upload vehicle files.' }, { status: 401 })
  try {
    await completeUpload(user, Number(id))
    revalidatePath('/', 'layout')
    return Response.json({ ok: true })
  } catch (err) {
    return fail(err)
  }
}
