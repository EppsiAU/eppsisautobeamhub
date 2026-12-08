import { desc, eq } from 'drizzle-orm'
import { db } from '../../db'
import { announcements, events, users } from '../../db/schema'
import { toTag } from './announcement-rules'
import type { Announcement } from './fixtures'

const fields = {
  id: announcements.id,
  title: announcements.title,
  body: announcements.body,
  tag: announcements.tag,
  pinned: announcements.pinned,
  publishedAt: announcements.publishedAt,
  updatedAt: announcements.updatedAt,
  eventId: announcements.eventId,
  eventSlug: events.slug,
  eventName: events.name,
  author: users.displayName,
}

const base = () =>
  db
    .select(fields)
    .from(announcements)
    .leftJoin(events, eq(announcements.eventId, events.id))
    .leftJoin(users, eq(announcements.authorId, users.id))
    .$dynamic()

type Row = Awaited<ReturnType<typeof base>>[number]

const toAnnouncement = (r: Row): Announcement => ({
  id: r.id,
  title: r.title,
  body: r.body,
  tag: toTag(r.tag),
  pinned: r.pinned,
  date: r.publishedAt.toISOString().slice(0, 10),
  edited: r.updatedAt.getTime() - r.publishedAt.getTime() > 60_000,
  eventId: r.eventId,
  eventSlug: r.eventSlug ?? undefined,
  eventName: r.eventName ?? undefined,
  author: r.author ?? 'Race control',
})

/** Pinned first, then newest. */
export async function listAnnouncements(limit?: number) {
  const q = base().orderBy(desc(announcements.pinned), desc(announcements.publishedAt), desc(announcements.id))
  const rows = limit ? await q.limit(limit) : await q
  return rows.map(toAnnouncement)
}

export async function announcementsForEvent(eventId: number) {
  const rows = await base()
    .where(eq(announcements.eventId, eventId))
    .orderBy(desc(announcements.pinned), desc(announcements.publishedAt), desc(announcements.id))
  return rows.map(toAnnouncement)
}

export async function getAnnouncement(id: number) {
  if (!Number.isInteger(id) || id <= 0) return null
  const [row] = await base().where(eq(announcements.id, id)).limit(1)
  return row ? toAnnouncement(row) : null
}
