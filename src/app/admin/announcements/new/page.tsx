import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { desc } from 'drizzle-orm'
import { db } from '../../../../../db'
import { events } from '../../../../../db/schema'
import { requireAdmin } from '@/lib/auth'
import { AnnouncementForm } from '@/components/admin/AnnouncementForm'

export const dynamic = 'force-dynamic'

export default async function NewAnnouncementPage() {
  await requireAdmin('/admin/announcements/new')
  const list = await db.select({ id: events.id, name: events.name }).from(events).orderBy(desc(events.startDate))
  return (
    <div className="pt-8">
      <Link href="/admin/announcements" className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-dust hover:text-paper">
        <ArrowLeft className="size-4" /> All announcements
      </Link>
      <h1 className="mt-6 font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">New announcement</h1>
      <div className="mt-10 max-w-5xl">
        <AnnouncementForm initial={null} events={list} />
      </div>
    </div>
  )
}
