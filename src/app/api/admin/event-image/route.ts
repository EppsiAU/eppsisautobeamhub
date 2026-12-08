import { getCurrentUser } from '@/lib/auth'
import { isStaff } from '@/lib/account-rules'
import { saveHeaderImage, sniffImage } from '@/lib/event-images'
import { IMAGE_MAX_BYTES } from '@/lib/event-rules'

const fail = (error: string, status = 400) => Response.json({ error }, { status })

/** Admins and organisers only: store an event header image and return its path for the event form. */
export async function POST(req: Request) {
  if (!isStaff(await getCurrentUser())) return fail('Only admins and organisers can upload images.', 403)

  let file: FormDataEntryValue | null
  try {
    file = (await req.formData()).get('image')
  } catch {
    return fail('The upload couldn’t be read — try again.')
  }
  if (!file || typeof file === 'string') return fail('Choose an image to upload.')
  if (file.size > IMAGE_MAX_BYTES) return fail(`Images must be ${IMAGE_MAX_BYTES / 1024 / 1024} MB or smaller.`)

  const bytes = new Uint8Array(await file.arrayBuffer())
  const ext = sniffImage(bytes)
  if (!ext) return fail('Use a JPEG, PNG, WebP or AVIF image.')

  try {
    return Response.json({ src: await saveHeaderImage(bytes, ext) })
  } catch (err) {
    console.error('Header image upload failed', err)
    return fail('The image couldn’t be saved — try again.', 500)
  }
}
