import type { Metadata } from 'next'
import Link from 'next/link'
import clsx from 'clsx'
import { listAnnouncements } from '@/lib/announcements'
import { ANNOUNCEMENT_TAGS, type AnnouncementTag } from '@/lib/announcement-rules'
import { Eyebrow } from '@/components/ui'
import { AnnouncementList } from '@/components/AnnouncementList'

export const metadata: Metadata = { title: 'Announcements', description: 'Official notices from race control.' }
export const dynamic = 'force-dynamic'

export default async function AnnouncementsPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const [{ tag }, all] = await Promise.all([searchParams, listAnnouncements()])
  const active = ANNOUNCEMENT_TAGS.includes(tag as AnnouncementTag) ? (tag as AnnouncementTag) : null
  const shown = active ? all.filter((a) => a.tag === active) : all
  const used = ANNOUNCEMENT_TAGS.filter((t) => all.some((a) => a.tag === t))

  return (
    <div className="mx-auto max-w-5xl px-5 pt-16 md:px-8">
      <Eyebrow>Race control</Eyebrow>
      <h1 className="mt-4 font-display text-[clamp(3rem,8vw,6rem)] font-black uppercase leading-[0.88]">
        Announce<span className="text-dust">ments</span>
      </h1>
      <p className="mt-5 max-w-xl text-dust">Official notices, bulletins and results news from the organisers.</p>

      {used.length > 1 && (
        <nav className="mt-8 flex flex-wrap gap-1" aria-label="Filter by type">
          {[null, ...used].map((t) => (
            <Link
              key={t ?? 'all'}
              href={t ? `/announcements?tag=${t}` : '/announcements'}
              className={clsx(
                'border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors',
                active === t ? 'border-paper bg-paper text-ink' : 'border-line text-dust hover:border-dust hover:text-paper',
              )}
            >
              {t ?? 'All'}
            </Link>
          ))}
        </nav>
      )}

      <div className="mt-8">
        {shown.length === 0 ? (
          <div className="border border-dashed border-line px-6 py-20 text-center">
            <p className="font-display text-3xl font-extrabold uppercase">All quiet in race control</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-dust">Official announcements will appear here.</p>
          </div>
        ) : (
          <AnnouncementList items={shown} full />
        )}
      </div>
    </div>
  )
}
