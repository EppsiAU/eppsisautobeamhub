import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowUpRight, Megaphone, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { requireAdmin } from '@/lib/auth'
import { listAnnouncements } from '@/lib/announcements'
import { fmtDate } from '@/lib/format'
import { deleteAnnouncement, setAnnouncementPinned } from '@/app/actions/announcements'
import { FormMessage } from '@/components/admin/fields'
import { ConfirmButton } from '@/components/ConfirmButton'

export const metadata: Metadata = { title: 'Announcements · Admin' }
export const dynamic = 'force-dynamic'

const btn =
  'flex items-center gap-1.5 border border-line px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-widest text-dust hover:border-dust hover:text-paper'

export default async function AdminAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; deleted?: string }>
}) {
  await requireAdmin('/admin/announcements')
  const [{ saved, deleted }, list] = await Promise.all([searchParams, listAnnouncements()])

  return (
    <div className="pt-10">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-black uppercase leading-[0.88]">
            Announce<span className="text-dust">ments</span>
          </h1>
          <p className="mt-3 max-w-xl text-dust">
            Official notices from race control. They appear on the home page and the announcements archive, and on the
            event page when linked to an event.
          </p>
        </div>
        <Link
          href="/admin/announcements/new"
          className="flex items-center gap-2 bg-signal px-5 py-3 font-display text-lg font-extrabold uppercase tracking-wider text-ink transition-colors hover:bg-paper"
        >
          <Megaphone className="size-5" /> New announcement
        </Link>
      </div>

      <div className="mt-6 space-y-2">
        {saved === 'new' && <FormMessage ok="Announcement published." />}
        {saved === 'edited' && <FormMessage ok="Announcement updated." />}
        {deleted && <FormMessage ok="Announcement deleted." />}
      </div>

      {list.length === 0 ? (
        <div className="mt-8 flex flex-col items-center border border-dashed border-line px-6 py-20 text-center">
          <p className="font-display text-3xl font-extrabold uppercase">No announcements yet</p>
          <p className="mt-2 max-w-sm text-sm text-dust">Post the first one and it shows on the home page straight away.</p>
          <Link href="/admin/announcements/new" className="mt-6 border border-paper/40 px-4 py-2 text-sm hover:border-paper">
            Write an announcement
          </Link>
        </div>
      ) : (
        <ul className="mt-8 border-t border-line">
          {list.map((a) => (
            <li key={a.id} className="grid gap-4 border-b border-line py-5 md:grid-cols-[1fr_auto] md:items-center">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-smoke">
                  <span className="tabular">{fmtDate(a.date)}</span>
                  <span className="border border-line px-1.5 py-0.5 text-[10px] text-dust">{a.tag}</span>
                  {a.pinned && (
                    <span className="flex items-center gap-1 border border-signal/60 px-1.5 py-0.5 text-[10px] text-signal">
                      <Pin className="size-3" /> Pinned
                    </span>
                  )}
                  <span>{a.author}</span>
                  {a.eventName && <span>· {a.eventName}</span>}
                </p>
                <Link href={`/admin/announcements/${a.id}`} className="mt-2 block font-medium text-paper hover:text-signal">
                  {a.title}
                </Link>
                <p className="mt-1 line-clamp-2 max-w-3xl text-sm text-dust">{a.body}</p>
              </div>
              <div className="flex flex-wrap gap-2 md:justify-end">
                <Link href={`/admin/announcements/${a.id}`} className={btn}>
                  <Pencil className="size-3.5" /> Edit
                </Link>
                <form action={setAnnouncementPinned}>
                  <input type="hidden" name="id" value={a.id} />
                  <button name="pinned" value={a.pinned ? 'false' : 'true'} className={btn}>
                    {a.pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />} {a.pinned ? 'Unpin' : 'Pin'}
                  </button>
                </form>
                <form action={deleteAnnouncement}>
                  <input type="hidden" name="id" value={a.id} />
                  <ConfirmButton message={`Delete “${a.title}”?`} className={btn.replace('hover:border-dust hover:text-paper', 'hover:border-red hover:text-red')}>
                    <Trash2 className="size-3.5" /> Delete
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Link href="/announcements" className="mt-6 inline-flex items-center gap-1.5 text-sm text-dust hover:text-signal">
        Public archive <ArrowUpRight className="size-4" />
      </Link>
    </div>
  )
}
