import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { desc } from 'drizzle-orm'
import { db } from '../../../../../db'
import { events } from '../../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { getAnnouncement } from '@/lib/announcements'
import { fmtDate } from '@/lib/format'
import { deleteAnnouncement } from '@/app/actions/announcements'
import { AnnouncementForm } from '@/components/admin/AnnouncementForm'
import { ConfirmButton } from '@/components/ConfirmButton'

export const dynamic = 'force-dynamic'

export default async function EditAnnouncementPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  await requireAdmin(`/admin/announcements/${id}`)
  const [a, list] = await Promise.all([
    getAnnouncement(Number(id)),
    db.select({ id: events.id, name: events.name }).from(events).orderBy(desc(events.startDate)),
  ])
  if (!a) notFound()

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/admin/announcements" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
          <ArrowLeft className="size-4" /> All announcements
        </Link>
        <form action={deleteAnnouncement}>
          <input type="hidden" name="id" value={a.id} />
          <ConfirmButton
            message={`Delete “${a.title}”? It disappears from the site straight away.`}
            className="inline-flex items-center gap-1.5 text-sm text-dust hover:text-red"
          >
            <Trash2 className="size-4" /> Delete announcement
          </ConfirmButton>
        </form>
      </div>
      <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">Edit announcement</h1>
      <p className="mt-3 text-dust">
        Published {fmtDate(a.date)} by {a.author}.
      </p>
      <div className="mt-10 max-w-5xl">
        <AnnouncementForm initial={a} events={list} />
      </div>
    </div>
  )
}
