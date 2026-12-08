import Link from 'next/link'
import { Pin } from 'lucide-react'
import clsx from 'clsx'
import type { Announcement } from '@/lib/fixtures'
import { fmtDate } from '@/lib/format'

/** Official announcements as a stack of cards. `full` shows every paragraph instead of a two-line preview. */
export function AnnouncementList({
  items,
  full = false,
  showEvent = true,
}: {
  items: Announcement[]
  full?: boolean
  showEvent?: boolean
}) {
  return (
    <ul className="space-y-px">
      {items.map((a) => (
        <li
          key={a.id}
          id={`a${a.id}`}
          className={clsx(
            'grid scroll-mt-24 gap-4 border-l-2 bg-pit p-5 transition-colors hover:border-signal sm:grid-cols-[120px_1fr]',
            a.pinned ? 'border-signal/70' : 'border-line',
          )}
        >
          <div className="font-mono text-xs text-smoke">
            <p className="tabular">{fmtDate(a.date)}</p>
            <p className="mt-1.5 inline-block border border-line px-1.5 py-0.5 text-[10px] uppercase tracking-widest text-dust">{a.tag}</p>
            {a.pinned && (
              <p className="mt-1.5 flex items-center gap-1 text-[10px] uppercase tracking-widest text-signal">
                <Pin className="size-3" /> Pinned
              </p>
            )}
          </div>
          <div className="min-w-0">
            <h3 className="font-medium text-paper">
              {full ? (
                a.title
              ) : (
                <Link href={`/announcements#a${a.id}`} className="hover:text-signal">
                  {a.title}
                </Link>
              )}
            </h3>
            {full ? (
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-dust">
                {a.body.split(/\n\s*\n/).map((p, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {p}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-sm leading-relaxed text-dust">{a.body}</p>
            )}
            <p className="mt-3 font-mono text-[11px] uppercase tracking-widest text-smoke">
              {a.author}
              {a.edited && ' · edited'}
              {showEvent && a.eventSlug && (
                <>
                  {' · '}
                  <Link href={`/events/${a.eventSlug}`} className="text-dust underline-offset-4 hover:text-signal hover:underline">
                    {a.eventName}
                  </Link>
                </>
              )}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
